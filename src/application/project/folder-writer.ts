import {
  definitionsOf,
  type Method,
  type Piece,
  type PieceDefinition,
  type PieceWrite,
  type Project,
} from '../../domain/project';
import {
  FolderFileNotOurs,
  type PieceDocument,
  type ProjectFolder,
} from '../../ports/projects-folder';
import { digestOf, pieceFileText } from '../../ports/piece-file';
import type { Timer } from '../utils/timer';

const afterAChange = 2000;
const atTheLatest = 10000;

export interface WriteChange extends PieceWrite {
  readonly pieceId: string;
}

export type PieceState = 'written' | 'waiting' | 'failed' | 'changed';

export interface FileContent {
  readonly blob: Blob;
  readonly text: string;
  readonly digest: string;
  readonly strict: boolean;
}

export interface FileChange {
  readonly pieceId: string;
  readonly content: FileContent;
}

export interface FolderWriter {
  changed(pieceId: string): void;
  observe(pieceId: string): void;
  settled(): Promise<void>;
  writeNow(): void;
  stop(): void;
  stateOf(pieceId: string): PieceState;
  changeOf(pieceId: string): FileContent | undefined;
  changes(): readonly FileChange[];
  watchChanges(listener: () => void): () => void;
  reread(pieceId: string): Promise<FileContent | undefined>;
}

export interface FolderWriterOptions {
  readonly method: Method;
  readonly folder: ProjectFolder;
  readonly project: () => Project;
  readonly record: (change: WriteChange) => Promise<void>;
  readonly timer: Timer;
  readonly couldNotWrite?: () => void;
  readonly wroteAgain?: () => void;
}

interface Watched {
  dirty?: boolean;
  since?: number;
  at?: number;
  cancel?: () => void;
  running?: boolean;
  failed?: boolean;
  retrying?: boolean;
  failing?: boolean;
  changed?: FileContent;
  started?: Promise<void>;
}

interface Held {
  readonly definitions: ReadonlyMap<string, PieceDefinition>;
  readonly folder: ProjectFolder;
  readonly project: () => Project;
  readonly record: (change: WriteChange) => Promise<void>;
  readonly timer: Timer;
  readonly couldNotWrite: () => void;
  readonly wroteAgain: () => void;
  readonly watched: Map<string, Watched>;
  readonly told: Set<() => void>;
  leaving: boolean;
  stopped: boolean;
}

const permanent = (error: unknown): boolean =>
  error instanceof FolderFileNotOurs ||
  error instanceof TypeError ||
  (error instanceof DOMException && error.name === 'TypeMismatchError');

const watchedOf = (held: Held, pieceId: string): Watched => {
  let state = held.watched.get(pieceId);
  if (state === undefined) {
    state = {};
    held.watched.set(pieceId, state);
  }
  return state;
};

export const documentOf = (definition: PieceDefinition, piece: Piece): PieceDocument => ({
  directory: definition.id,
  stem: piece.stem,
  id: piece.id,
  definition: piece.definition,
  parent: piece.parent,
  order: piece.order,
  facets: definition.facets.map(({ id, label, addedLater }) => ({
    label,
    ...(addedLater === undefined ? {} : { addedLater }),
    text: piece.facets[id] ?? '',
  })),
});

const pieceOf = (
  held: Held,
  pieceId: string,
): { readonly piece: Piece; readonly document: PieceDocument } | undefined => {
  const piece = held.project().pieces.find(({ id }) => id === pieceId);
  if (piece === undefined) return undefined;
  return { piece, document: documentOf(held.definitions.get(piece.definition)!, piece) };
};

const oursOf = (piece: Piece): readonly string[] =>
  [piece.written, piece.pending].filter((digest): digest is string => digest !== undefined);

const isTheirs = (held: Held, pieceId: string, digest: string): boolean =>
  held.project().pieces.some((piece) => piece.id === pieceId && !oursOf(piece).includes(digest));

const contentOf = async (blob: Blob): Promise<FileContent> => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let strict = true;
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    strict = false;
    text = new TextDecoder().decode(bytes);
  }
  return { blob, text, digest: await digestOf(text), strict };
};

const notify = (held: Held): void => {
  for (const listener of held.told) listener();
};

const enter = (held: Held, pieceId: string, content: FileContent): void => {
  watchedOf(held, pieceId).changed = content;
  notify(held);
};

const refused = async (held: Held, piece: Piece, document: PieceDocument): Promise<void> => {
  const blob = await held.folder.read(document.directory, document.stem);
  if (blob === undefined) throw new Error(`the file for ${piece.id} is not there`);
  const content = await contentOf(blob);
  if (content.digest === (await digestOf(pieceFileText(document)))) {
    await held.record({ pieceId: piece.id, written: content.digest });
    return;
  }
  if (isTheirs(held, piece.id, content.digest)) enter(held, piece.id, content);
};

const withoutEmptyAdditions = (document: PieceDocument): PieceDocument => ({
  ...document,
  facets: document.facets.filter(({ addedLater, text }) => addedLater !== true || text !== ''),
});

const isUpToDate = async (
  { written }: Piece,
  document: PieceDocument,
  digest: string,
): Promise<boolean> =>
  digest === written ||
  (await digestOf(pieceFileText(withoutEmptyAdditions(document)))) === written;

const writePiece = async (held: Held, piece: Piece, document: PieceDocument): Promise<void> => {
  const digest = await digestOf(pieceFileText(document));
  const fileMayHold = piece.pending ?? piece.written;
  if (fileMayHold === piece.written && (await isUpToDate(piece, document, digest))) return;
  await held.record({ pieceId: piece.id, pending: digest });
  if (held.stopped) return;
  let written: string;
  try {
    written = await held.folder.write(document, oursOf(piece));
  } catch (error) {
    if (!(error instanceof FolderFileNotOurs)) throw error;
    await refused(held, piece, document);
    return;
  }
  await held.record({ pieceId: piece.id, written });
};

const readOnOpen = async (held: Held, pieceId: string, document: PieceDocument): Promise<void> => {
  const blob = await held.folder.read(document.directory, document.stem).catch(() => undefined);
  if (blob === undefined) return;
  const content = await contentOf(blob);
  const now = pieceOf(held, pieceId);
  if (now === undefined) return;
  const wouldWrite = await digestOf(pieceFileText(now.document));
  if (!isTheirs(held, pieceId, content.digest)) return;
  if (content.digest === wouldWrite) {
    await held.record({ pieceId, written: content.digest });
    return;
  }
  enter(held, pieceId, content);
};

const observe = (held: Held, pieceId: string): void => {
  const state = watchedOf(held, pieceId);
  const found = pieceOf(held, pieceId);
  if (found === undefined) return;
  state.running = true;
  state.started = (async (): Promise<void> => {
    try {
      await readOnOpen(held, pieceId, found.document);
    } finally {
      state.running = false;
      state.started = undefined;
      schedule(held, pieceId);
    }
  })().catch(() => undefined);
};

const reread = async (held: Held, pieceId: string): Promise<FileContent | undefined> => {
  const found = pieceOf(held, pieceId);
  if (found === undefined) return undefined;
  const blob = await held.folder.read(found.document.directory, found.document.stem);
  if (blob === undefined) return undefined;
  const content = await contentOf(blob);
  const state = watchedOf(held, pieceId);
  if (state.changed !== undefined && state.changed.digest !== content.digest) {
    state.changed = content;
    notify(held);
  }
  return content;
};

const start = (held: Held, pieceId: string): void => {
  const state = watchedOf(held, pieceId);
  if (state.failed || state.running) return;
  const found = pieceOf(held, pieceId);
  if (found === undefined) return;
  if (state.changed !== undefined) return;
  const { piece, document } = found;
  state.cancel?.();
  state.cancel = undefined;
  state.running = true;
  state.dirty = false;
  state.retrying = false;
  state.since = undefined;
  state.at = undefined;
  state.started = (async (): Promise<void> => {
    try {
      await writePiece(held, piece, document);
      if (state.failing === true) {
        state.failing = false;
        held.wroteAgain();
      }
    } catch (error) {
      if (permanent(error)) {
        state.failed = true;
        return;
      }
      state.dirty = true;
      state.retrying = true;
      state.failing = true;
      state.since = held.timer.now();
      state.at = held.timer.now();
      held.couldNotWrite();
    } finally {
      state.running = false;
      state.started = undefined;
      schedule(held, pieceId);
    }
  })();
};

const schedule = (held: Held, pieceId: string): void => {
  const state = watchedOf(held, pieceId);
  if (held.stopped || !state.dirty) return;
  const due = Math.min(state.at! + afterAChange, state.since! + atTheLatest);
  const wait = held.leaving && !state.retrying ? 0 : due - held.timer.now();
  if (wait > 0) {
    state.cancel?.();
    state.cancel = held.timer.after(wait, () => {
      state.cancel = undefined;
      start(held, pieceId);
    });
    return;
  }
  start(held, pieceId);
};

const changed = (held: Held, pieceId: string): void => {
  const state = watchedOf(held, pieceId);
  if (state.changed !== undefined && !isTheirs(held, pieceId, state.changed.digest)) {
    state.changed = undefined;
    notify(held);
  }
  if (!state.dirty) {
    state.dirty = true;
    state.since = held.timer.now();
  }
  state.at = held.timer.now();
  schedule(held, pieceId);
};

const writeNow = (held: Held): void => {
  held.leaving = true;
  for (const [pieceId, state] of held.watched) {
    state.retrying = false;
    schedule(held, pieceId);
  }
};

const stop = (held: Held): void => {
  held.stopped = true;
  for (const state of held.watched.values()) state.cancel?.();
};

const inFlight = (held: Held): readonly Promise<void>[] =>
  [...held.watched.values()].flatMap(({ started }) => (started === undefined ? [] : [started]));

const settled = async (held: Held): Promise<void> => {
  let pending = inFlight(held);
  while (pending.length > 0) {
    await Promise.all(pending);
    pending = inFlight(held);
  }
};

const stateOf = (held: Held, pieceId: string): PieceState => {
  const state = held.watched.get(pieceId);
  if (state?.failed === true) return 'failed';
  if (state?.changed !== undefined) return 'changed';
  return state !== undefined && (state.dirty || state.running) ? 'waiting' : 'written';
};

export const folderWriter = (options: FolderWriterOptions): FolderWriter => {
  const held: Held = {
    definitions: definitionsOf(options.method),
    folder: options.folder,
    project: options.project,
    record: async (change) => {
      if (!held.stopped) await options.record(change);
    },
    timer: options.timer,
    couldNotWrite: () => {
      if (!held.stopped) options.couldNotWrite?.();
    },
    wroteAgain: () => {
      if (!held.stopped) options.wroteAgain?.();
    },
    watched: new Map(),
    told: new Set(),
    leaving: false,
    stopped: false,
  };
  return {
    changed: (pieceId) => changed(held, pieceId),
    observe: (pieceId) => observe(held, pieceId),
    settled: () => settled(held),
    writeNow: () => writeNow(held),
    stop: () => stop(held),
    stateOf: (pieceId) => stateOf(held, pieceId),
    changeOf: (pieceId) => held.watched.get(pieceId)?.changed,
    changes: () =>
      [...held.watched].flatMap(([pieceId, state]) =>
        state.changed === undefined ? [] : [{ pieceId, content: state.changed }],
      ),
    watchChanges: (listener) => {
      held.told.add(listener);
      return () => held.told.delete(listener);
    },
    reread: (pieceId) => reread(held, pieceId),
  };
};
