import {
  definitionsOf,
  type Method,
  type Piece,
  type PieceDefinition,
  type PieceWrite,
  type Project,
} from '../domain/project';
import { FolderFileNotOurs, type PieceDocument } from '../ports/projects-folder';
import { digestOf, pieceFileText } from '../ports/piece-file';
import type { ProjectFolder } from './projects-folder';

const afterAChange = 2000;
const atTheLatest = 10000;

export interface Timer {
  now(): number;
  after(ms: number, run: () => void): () => void;
}

export interface WriteChange extends PieceWrite {
  readonly pieceId: string;
}

export type PieceState = 'written' | 'waiting' | 'failed';

export interface FolderWriter {
  changed(pieceId: string): void;
  settled(): Promise<void>;
  stateOf(pieceId: string): PieceState;
}

export interface FolderWriterOptions {
  readonly method: Method;
  readonly folder: ProjectFolder;
  readonly project: () => Project;
  readonly record: (change: WriteChange) => Promise<void>;
  readonly timer: Timer;
}

interface Watched {
  dirty: boolean;
  since?: number;
  at?: number;
  cancel?: () => void;
  running: boolean;
  failed: boolean;
  started?: Promise<void>;
}

interface Held {
  readonly definitions: ReadonlyMap<string, PieceDefinition>;
  readonly folder: ProjectFolder;
  readonly project: () => Project;
  readonly record: (change: WriteChange) => Promise<void>;
  readonly timer: Timer;
  readonly watched: Map<string, Watched>;
}

const permanent = (error: unknown): boolean =>
  error instanceof FolderFileNotOurs ||
  error instanceof TypeError ||
  (error instanceof DOMException && error.name === 'TypeMismatchError');

const watchedOf = (held: Held, pieceId: string): Watched => {
  let state = held.watched.get(pieceId);
  if (state === undefined) {
    state = { dirty: false, running: false, failed: false };
    held.watched.set(pieceId, state);
  }
  return state;
};

const documentOf = (definition: PieceDefinition, piece: Piece): PieceDocument => ({
  directory: definition.id,
  stem: piece.stem,
  id: piece.id,
  definition: piece.definition,
  parent: piece.parent,
  order: piece.order,
  facets: definition.facets.map(({ id, label }) => ({ label, text: piece.facets[id] ?? '' })),
});

const oursOf = (piece: Piece): readonly string[] =>
  [piece.written, piece.pending].filter((digest): digest is string => digest !== undefined);

const writePiece = async (held: Held, piece: Piece, document: PieceDocument): Promise<void> => {
  const digest = await digestOf(pieceFileText(document));
  const fileMayHold = piece.pending ?? piece.written;
  if (digest === piece.written && fileMayHold === piece.written) return;
  await held.record({ pieceId: piece.id, pending: digest });
  await held.record({
    pieceId: piece.id,
    written: await held.folder.write(document, oursOf(piece)),
  });
};

const start = (held: Held, pieceId: string): void => {
  const state = watchedOf(held, pieceId);
  if (state.failed || state.running || !state.dirty) return;
  const piece = held.project().pieces.find(({ id }) => id === pieceId);
  if (piece === undefined) return;
  const document = documentOf(held.definitions.get(piece.definition)!, piece);
  state.cancel?.();
  state.cancel = undefined;
  state.running = true;
  state.dirty = false;
  state.since = undefined;
  state.at = undefined;
  state.started = (async (): Promise<void> => {
    try {
      await writePiece(held, piece, document);
    } catch (error) {
      if (permanent(error)) {
        state.failed = true;
        return;
      }
      state.dirty = true;
      state.since = held.timer.now();
      state.at = held.timer.now();
    } finally {
      state.running = false;
      state.started = undefined;
      schedule(held, pieceId);
    }
  })();
};

const schedule = (held: Held, pieceId: string): void => {
  const state = watchedOf(held, pieceId);
  if (state.failed || !state.dirty) return;
  const wait = Math.min(state.at! + afterAChange, state.since! + atTheLatest) - held.timer.now();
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
  if (state.failed) return;
  if (!state.dirty) {
    state.dirty = true;
    state.since = held.timer.now();
  }
  state.at = held.timer.now();
  schedule(held, pieceId);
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
  return state !== undefined && (state.dirty || state.running) ? 'waiting' : 'written';
};

export const folderWriter = (options: FolderWriterOptions): FolderWriter => {
  const held: Held = {
    definitions: definitionsOf(options.method),
    folder: options.folder,
    project: options.project,
    record: options.record,
    timer: options.timer,
    watched: new Map(),
  };
  return {
    changed: (pieceId) => changed(held, pieceId),
    settled: () => settled(held),
    stateOf: (pieceId) => stateOf(held, pieceId),
  };
};
