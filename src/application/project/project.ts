import {
  branch as withBranch,
  definitionsOf,
  elaborate as withFacet,
  nameOf,
  newProject,
  recorded,
  type FacetDefinition,
  type Method,
  type Piece,
  type PieceDefinition,
  type PieceWrite,
  type Project,
} from '../../domain/project';
import { facetsIn, pieceFileText } from '../../ports/piece-file';
import type { PieceDocument } from '../../ports/projects-folder';
import type { ProjectStore } from '../../ports/project-store';
import {
  documentOf,
  folderWriter,
  type FileContent,
  type FolderWriter,
  type PieceState,
  type WriteChange,
} from './folder-writer';
import type { HeldFolder, ProjectFolder, StartedProject } from '../../ports/projects-folder';
import { restoredFrom, unheldIn, type HeldProject, type Rehomed } from '../restore/restore';
import { inTime, realTimer, type Timer } from '../utils/timer';

export interface FacetView {
  readonly id: string;
  readonly label: string;
  readonly shortName?: string;
  readonly text: string;
  readonly guidance?: string;
}

export interface PieceView {
  readonly id: string;
  readonly name: string;
  readonly facets: readonly FacetView[];
  readonly longFacets: readonly FacetView[];
  readonly children: readonly PieceView[];
  readonly numbered?: { readonly label: string; readonly number: number };
  readonly plural?: string;
  readonly childLabel?: string;
}

export interface ChangedPiece {
  readonly id: string;
  readonly name: string;
  readonly text: string;
  readonly usable: boolean;
}

export interface WriteListener {
  readonly failed: () => void;
  readonly wroteAgain: () => void;
}

export interface OpenProject {
  readonly title: string;
  readonly folderName: string;
  readonly root: PieceView;
  readonly folder?: ProjectFolder;
  readonly taken: Promise<void>;
  readonly stateOf: (pieceId: string) => PieceState;
  readonly settled: () => Promise<void>;
  readonly read: (pieceId: string) => PieceView;
  readonly elaborate: (pieceId: string, facetId: string, text: string) => Promise<void>;
  readonly branch: (
    pieceId: string,
  ) => Promise<{ readonly project: OpenProject; readonly added: string }>;
  readonly changes: () => readonly ChangedPiece[];
  readonly watchChanges: (listener: () => void) => () => void;
  readonly keepMine: (pieceId: string, label: string) => Promise<string | undefined>;
  readonly useTheFiles: (pieceId: string, label: string) => Promise<string | undefined>;
  readonly connect: (folder: ProjectFolder) => void;
  readonly reconnect: (folder: ProjectFolder) => void;
  readonly watchWrites: (listener: WriteListener) => void;
  readonly leave: () => Promise<void>;
}

interface Connection {
  readonly folder: ProjectFolder;
  readonly writing: FolderWriter;
}

interface Watcher {
  readonly listener: () => void;
  stop: () => void;
}

interface Opened {
  readonly method: Method;
  readonly store: ProjectStore;
  readonly newId: () => string;
  readonly timer: Timer;
  readonly settling: Map<string, Promise<string | undefined>>;
  readonly watching: Set<Watcher>;
  readonly taken: PromiseWithResolvers<void>;
  connection?: Connection;
  readonly writeListeners: Set<WriteListener>;
  project: Project;
  left: boolean;
}

const drop = (opened: Opened): void => {
  opened.left = true;
  opened.connection?.writing.stop();
  opened.taken.resolve();
};

const saving = async (opened: Opened, project: Project): Promise<void> => {
  try {
    await opened.store.save(project);
  } catch (error) {
    if (!opened.store.refusedTheSave(error)) throw error;
    drop(opened);
  }
};

const saveUnlessLeft = async (opened: Opened, project: Project): Promise<void> => {
  if (!opened.left) await saving(opened, project);
};

// shortcut: a child is named for its definition and its place, until the method's own names arrive with their guidance in #4.
const listed = (project: Project, method: Method): PieceView => {
  const definitions = definitionsOf(method);

  const viewOf = (
    piece: Piece,
    { id, label, shortName, guidance }: FacetDefinition,
  ): FacetView => ({
    id,
    label,
    ...(shortName === undefined ? {} : { shortName }),
    text: piece.facets[id] ?? '',
    ...(guidance === undefined ? {} : { guidance }),
  });

  const listedUnder = (
    piece: Piece,
    definition: PieceDefinition,
    name: string,
    numbered: PieceView['numbered'],
  ): PieceView => ({
    id: piece.id,
    name,
    ...(numbered === undefined ? {} : { numbered }),
    facets: definition.facets
      .filter(({ long }) => long !== true)
      .map((facet) => viewOf(piece, facet)),
    longFacets: definition.facets
      .filter(({ long }) => long === true)
      .map((facet) => viewOf(piece, facet)),
    ...(definition.plural === undefined ? {} : { plural: definition.plural }),
    ...(definition.childDefinition === undefined
      ? {}
      : { childLabel: definition.childDefinition.label }),
    children: project.pieces
      .filter(({ parent }) => parent === piece.id)
      .sort((one, other) => one.order - other.order)
      .map((child, at) => {
        const childDefinition = definitions.get(child.definition)!;
        return listedUnder(child, childDefinition, nameOf(childDefinition, child.parent, at), {
          label: childDefinition.label,
          number: at + 1,
        });
      }),
  });

  const root = project.pieces.find(({ parent }) => parent === null)!;
  const name = nameOf(method.rootDefinition, root.parent, root.order);
  return listedUnder(root, method.rootDefinition, name, undefined);
};

const pieceIn = (root: PieceView, pieceId: string): PieceView | undefined => {
  if (root.id === pieceId) return root;
  for (const child of root.children) {
    const found = pieceIn(child, pieceId);
    if (found !== undefined) return found;
  }
  return undefined;
};

const documentFor = (opened: Opened, pieceId: string): PieceDocument => {
  const piece = opened.project.pieces.find(({ id }) => id === pieceId)!;
  return documentOf(definitionsOf(opened.method).get(piece.definition)!, piece);
};

const facetsOfTheFile = (
  document: PieceDocument,
  content: FileContent,
): readonly string[] | undefined => (content.strict ? facetsIn(content.text, document) : undefined);

const changedPieces = (opened: Opened): readonly ChangedPiece[] => {
  if (opened.connection === undefined) return [];
  const { writing } = opened.connection;
  const contents = new Map(writing.changes().map(({ pieceId, content }) => [pieceId, content]));
  const tree = listed(opened.project, opened.method);
  const definitions = definitionsOf(opened.method);
  return opened.project.pieces.flatMap((piece) => {
    const content = contents.get(piece.id);
    if (content === undefined) return [];
    const document = documentOf(definitions.get(piece.definition)!, piece);
    return [
      {
        id: piece.id,
        name: pieceIn(tree, piece.id)!.name,
        text: content.text,
        usable: facetsOfTheFile(document, content) !== undefined,
      },
    ];
  });
};

const putFacets = (
  project: Project,
  pieceId: string,
  definition: PieceDefinition,
  facets: readonly string[],
): Project => {
  let next = project;
  for (const [at, facet] of definition.facets.entries())
    next = withFacet(next, pieceId, facet.id, facets[at]!);
  return next;
};

// shortcut: a file that is gone is recorded as pending alone, so the write path recreates it; upgrade when the folder writer can record that a file is gone.
const theDigestFound = (shown: FileContent, found: FileContent | undefined): PieceWrite =>
  found === undefined
    ? { pending: shown.digest }
    : { written: found.digest, pending: found.digest };

interface Choosing {
  readonly opened: Opened;
  readonly pieceId: string;
  readonly document: PieceDocument;
  readonly label: string;
  readonly shown: FileContent;
}

type Choice = (choosing: Choosing) => Promise<string | undefined>;

const folderNow = (opened: Opened): ProjectFolder => opened.connection!.folder;

const writerNow = (opened: Opened): FolderWriter => opened.connection!.writing;

const keepingMine: Choice = async ({ opened, pieceId, document, label, shown }) => {
  const copy = await folderNow(opened).keepCopy(
    document.directory,
    document.stem,
    label,
    shown.blob,
  );
  const found = await writerNow(opened).reread(pieceId);
  if (found !== undefined && found.digest !== shown.digest) return undefined;
  const taken = (): Project => recorded(opened.project, pieceId, theDigestFound(shown, found));
  await saveUnlessLeft(opened, taken());
  opened.project = taken();
  writerNow(opened).changed(pieceId);
  return copy;
};

const usingTheFiles: Choice = async ({ opened, pieceId, document, label, shown }) => {
  const facets = facetsOfTheFile(document, shown);
  if (facets === undefined) return undefined;
  const definition = definitionsOf(opened.method).get(document.definition)!;
  const taken = (found: FileContent | undefined): Project =>
    recorded(
      putFacets(opened.project, pieceId, definition, facets),
      pieceId,
      theDigestFound(shown, found),
    );
  const thePiecesText = (): string => pieceFileText(documentFor(opened, pieceId));

  let copied = thePiecesText();
  let theChoiceIsRecorded = false;
  const putTheChoiceBack = async (): Promise<void> => {
    if (theChoiceIsRecorded) await saveUnlessLeft(opened, opened.project);
  };

  try {
    for (;;) {
      const copy = await folderNow(opened).keepCopy(
        document.directory,
        document.stem,
        label,
        copied,
      );
      const found = await writerNow(opened).reread(pieceId);
      if (found !== undefined && found.digest !== shown.digest) break;
      const ours = thePiecesText();
      if (ours !== copied) {
        copied = ours;
        continue;
      }
      await saveUnlessLeft(opened, taken(found));
      theChoiceIsRecorded = true;
      const afterTheSave = thePiecesText();
      if (afterTheSave !== copied) {
        copied = afterTheSave;
        continue;
      }
      opened.project = taken(found);
      writerNow(opened).changed(pieceId);
      return copy;
    }
  } catch (error) {
    await putTheChoiceBack();
    throw error;
  }

  await putTheChoiceBack();
  return undefined;
};

const settlingOf = async (
  opened: Opened,
  pieceId: string,
  label: string,
  choice: Choice,
): Promise<string | undefined> => {
  const { connection } = opened;
  if (connection === undefined) return undefined;
  const shown = connection.writing.changeOf(pieceId);
  if (shown === undefined) return undefined;
  const document = documentFor(opened, pieceId);
  return choice({ opened, pieceId, document, label, shown });
};

const settle = (
  opened: Opened,
  pieceId: string,
  choice: Choice,
  label: string,
): Promise<string | undefined> => {
  const running = opened.settling.get(pieceId);
  if (running !== undefined) return running;
  const one = settlingOf(opened, pieceId, label, choice);
  opened.settling.set(pieceId, one);
  return one.finally(() => opened.settling.delete(pieceId));
};

const watchingTheWriter = (opened: Opened, listener: () => void): (() => void) => {
  const watcher: Watcher = {
    listener,
    stop: opened.connection?.writing.watchChanges(listener) ?? (() => undefined),
  };
  opened.watching.add(watcher);
  return () => {
    watcher.stop();
    opened.watching.delete(watcher);
  };
};

const connecting = (opened: Opened, folder: ProjectFolder): void => {
  if (opened.left || opened.connection !== undefined) return;
  const writing = folderWriter({
    method: opened.method,
    folder,
    project: () => opened.project,
    record: async (change: WriteChange) => {
      opened.project = recorded(opened.project, change.pieceId, change);
      await saving(opened, opened.project);
    },
    timer: opened.timer,
    couldNotWrite: () => {
      for (const listener of opened.writeListeners) listener.failed();
    },
    wroteAgain: () => {
      for (const listener of opened.writeListeners) listener.wroteAgain();
    },
  });
  opened.connection = { folder, writing };
  for (const watcher of opened.watching) watcher.stop = writing.watchChanges(watcher.listener);
  for (const piece of opened.project.pieces) {
    writing.changed(piece.id);
    writing.observe(piece.id);
  }
};

const reconnecting = (opened: Opened, folder: ProjectFolder): void => {
  if (opened.left) return;
  opened.connection?.writing.stop();
  opened.connection = undefined;
  connecting(opened, folder);
  for (const { listener } of opened.watching) listener();
};

const everythingSettled = async (opened: Opened): Promise<void> => {
  do {
    await Promise.allSettled(opened.settling.values());
    await opened.connection?.writing.settled();
  } while (opened.settling.size > 0);
};

const leaving = async (opened: Opened): Promise<void> => {
  opened.connection?.writing.writeNow();
  await inTime(opened.timer, everythingSettled(opened));
  opened.left = true;
  opened.connection?.writing.stop();
};

const projectOf = (opened: Opened): OpenProject => ({
  title: opened.project.title,
  folderName: opened.project.folder ?? '',
  root: listed(opened.project, opened.method),
  taken: opened.taken.promise,
  get folder() {
    return opened.connection?.folder;
  },
  stateOf: (pieceId) => opened.connection?.writing.stateOf(pieceId) ?? 'written',
  settled: () => opened.connection?.writing.settled() ?? Promise.resolve(),

  read: (pieceId) => {
    const found = pieceIn(listed(opened.project, opened.method), pieceId);
    if (found === undefined) throw new Error(`the project has no piece ${pieceId}`);
    return found;
  },

  elaborate: (pieceId, facetId, text) => {
    opened.project = withFacet(opened.project, pieceId, facetId, text);
    opened.connection?.writing.changed(pieceId);
    return saveUnlessLeft(opened, opened.project);
  },

  branch: async (pieceId) => {
    const piece = opened.project.pieces.find(({ id }) => id === pieceId)!;
    const definition = definitionsOf(opened.method).get(piece.definition)!.childDefinition!;
    const id = opened.newId();
    opened.project = withBranch(opened.project, pieceId, definition, id);
    await saveUnlessLeft(opened, opened.project);
    opened.connection?.writing.changed(id);
    return { project: projectOf(opened), added: id };
  },

  changes: () => changedPieces(opened),
  watchChanges: (listener) => watchingTheWriter(opened, listener),
  keepMine: (pieceId, label) => settle(opened, pieceId, keepingMine, label),
  useTheFiles: (pieceId, label) => settle(opened, pieceId, usingTheFiles, label),
  connect: (folder) => connecting(opened, folder),
  reconnect: (folder) => reconnecting(opened, folder),
  watchWrites: (listener) => {
    opened.writeListeners.add(listener);
  },
  leave: () => leaving(opened),
});

const openedWith = (
  method: Method,
  store: ProjectStore,
  project: Project,
  newId: () => string = () => crypto.randomUUID(),
  timer: Timer = realTimer,
): Opened => ({
  method,
  store,
  newId,
  timer,
  settling: new Map(),
  watching: new Set(),
  taken: Promise.withResolvers<void>(),
  writeListeners: new Set(),
  project,
  left: false,
});

const droppedWhenTaken = (opened: Opened, claim: { readonly taken: Promise<void> }): void => {
  void claim.taken.then(() => drop(opened));
};

export const openProject = async (
  method: Method,
  store: ProjectStore,
  project: Project,
  newId?: () => string,
  folder?: ProjectFolder,
  timer?: Timer,
  claim?: { readonly taken: Promise<void> },
): Promise<OpenProject> => {
  const opened = openedWith(method, store, project, newId, timer);
  if (folder !== undefined) connecting(opened, folder);
  if (claim !== undefined) droppedWhenTaken(opened, claim);
  return projectOf(opened);
};

export const startProject = async (
  method: Method,
  store: ProjectStore,
  title: string,
  started: StartedProject,
  newId: () => string = () => crypto.randomUUID(),
  timer: Timer = realTimer,
): Promise<OpenProject> => {
  const claim = await store.claim(started.name);
  const project: Project = { ...newProject(method, newId, title), folder: started.name };
  await store.save(project);
  await store.show(started.name);
  return openProject(method, store, project, newId, started.folder, timer, claim);
};

export interface OpenedFromItsFolder {
  readonly opened: OpenProject;
  readonly folder: string;
  readonly unopened: readonly string[];
  readonly rehomed: readonly Rehomed[];
}

export const openFromItsFolder = async (
  method: Method,
  store: ProjectStore,
  held: HeldProject,
  copyLabels: readonly string[],
  newId: () => string = () => crypto.randomUUID(),
  timer: Timer = realTimer,
): Promise<OpenedFromItsFolder | undefined> => {
  const claim = await store.claim(held.name);
  const restored = await restoredFrom(method, held, copyLabels, newId);
  if (restored === undefined) return undefined;
  await store.save(restored.project);
  await store.show(held.name);
  const opened = await openProject(
    method,
    store,
    restored.project,
    newId,
    held.folder,
    timer,
    claim,
  );
  return {
    opened,
    folder: held.name,
    unopened: restored.unopened,
    rehomed: restored.rehomed,
  };
};

interface ProjectFolders {
  folderFor(name: string, project: Project): Promise<ProjectFolder | undefined>;
  open(name: string): Promise<HeldProject | undefined>;
}

export interface TheBrowsersCopy {
  readonly opened: OpenProject;
  readonly connect: (
    projects: ProjectFolders,
    copyLabels: readonly string[],
  ) => Promise<readonly string[] | 'not-found'>;
}

export const openTheBrowsersCopy = async (
  method: Method,
  store: ProjectStore,
  folder: string,
  newId?: () => string,
  timer?: Timer,
): Promise<TheBrowsersCopy | undefined> => {
  const claim = await store.claim(folder);
  const project = await store.copyOf(folder);
  if (project === undefined) return undefined;
  await store.show(folder);
  const opened = openedWith(method, store, project, newId, timer);
  droppedWhenTaken(opened, claim);
  return {
    opened: projectOf(opened),
    connect: async (projects, copyLabels) => {
      const itsFolder = await projects.folderFor(folder, project);
      if (itsFolder === undefined) return 'not-found';
      connecting(opened, itsFolder);
      const held = await projects.open(folder);
      return held === undefined ? [] : unheldIn(method, opened.project, held, copyLabels);
    },
  };
};

export interface ShownProjectOpened {
  readonly opened: OpenProject;
  readonly held: HeldFolder;
}

export const openTheShownProject = async (
  method: Method,
  store: ProjectStore,
  heldIn: (shown: Project) => Promise<HeldFolder>,
  newId?: () => string,
  timer?: Timer,
): Promise<ShownProjectOpened | undefined> => {
  const shown = await store.load();
  if (shown === undefined) return undefined;
  const name = shown.folder;
  const claim = name === undefined ? undefined : await store.claim(name);
  const project = name === undefined ? shown : ((await store.copyOf(name)) ?? shown);
  const held = await heldIn(shown);
  const folder = held.kind === 'connected' ? held.folder : undefined;
  const opened = await openProject(method, store, project, newId, folder, timer, claim);
  return { opened, held };
};
