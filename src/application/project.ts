import {
  branch as withBranch,
  definitionsOf,
  elaborate as withFacet,
  nameOf,
  newProject,
  recorded,
  type Method,
  type Piece,
  type PieceDefinition,
  type PieceWrite,
  type Project,
} from '../domain/project';
import { facetsIn, pieceFileText } from '../ports/piece-file';
import type { PieceDocument } from '../ports/projects-folder';
import type { ProjectStore } from '../ports/project-store';
import {
  documentOf,
  folderWriter,
  type FileContent,
  type FolderWriter,
  type PieceState,
  type Timer,
  type WriteChange,
} from './folder-writer';
import type { ProjectFolder, StartedProject } from './projects-folder';
import { realTimer } from './timer';

export interface FacetView {
  readonly id: string;
  readonly label: string;
  readonly text: string;
}

export interface PieceView {
  readonly id: string;
  readonly name: string;
  readonly facets: readonly FacetView[];
  readonly longFacets: readonly FacetView[];
  readonly children: readonly PieceView[];
  readonly plural?: string;
  readonly childLabel?: string;
}

export interface ChangedPiece {
  readonly id: string;
  readonly name: string;
  readonly text: string;
  readonly usable: boolean;
}

export interface OpenProject {
  readonly title: string;
  readonly root: PieceView;
  readonly folder?: ProjectFolder;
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
}

interface Opened {
  readonly method: Method;
  readonly store: ProjectStore;
  readonly folder?: ProjectFolder;
  readonly newId: () => string;
  readonly settling: Map<string, Promise<string | undefined>>;
  writing?: FolderWriter;
  project: Project;
}

// shortcut: a child is named for its definition and its place, until the method's own names arrive with their guidance in #4.
const listed = (project: Project, method: Method): PieceView => {
  const definitions = definitionsOf(method);

  const listedUnder = (piece: Piece, definition: PieceDefinition, name: string): PieceView => ({
    id: piece.id,
    name,
    facets: definition.facets
      .filter(({ long }) => long !== true)
      .map(({ id, label }) => ({ id, label, text: piece.facets[id] ?? '' })),
    longFacets: definition.facets
      .filter(({ long }) => long === true)
      .map(({ id, label }) => ({ id, label, text: piece.facets[id] ?? '' })),
    ...(definition.plural === undefined ? {} : { plural: definition.plural }),
    ...(definition.childDefinition === undefined
      ? {}
      : { childLabel: definition.childDefinition.label }),
    children: project.pieces
      .filter(({ parent }) => parent === piece.id)
      .sort((one, other) => one.order - other.order)
      .map((child, at) => {
        const childDefinition = definitions.get(child.definition)!;
        return listedUnder(child, childDefinition, nameOf(childDefinition, child.parent, at));
      }),
  });

  const root = project.pieces.find(({ parent }) => parent === null)!;
  const name = nameOf(method.rootDefinition, root.parent, root.order);
  return listedUnder(root, method.rootDefinition, name);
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
  const piece = opened.project.pieces.find(({ id }) => id === pieceId);
  if (piece === undefined) throw new Error(`the project has no piece ${pieceId}`);
  return documentOf(definitionsOf(opened.method).get(piece.definition)!, piece);
};

const usableOf = (document: PieceDocument, content: FileContent): boolean =>
  content.strict && facetsIn(content.text, document) !== undefined;

const changedPieces = (opened: Opened): readonly ChangedPiece[] => {
  const writing = opened.writing;
  if (writing === undefined) return [];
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
        name: pieceIn(tree, piece.id)?.name ?? '',
        text: content.text,
        usable: usableOf(document, content),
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
    next = withFacet(next, pieceId, facet.id, facets[at] ?? '');
  return next;
};

const copyEveryVersionOfThePiece = async (
  opened: Opened,
  pieceId: string,
  document: PieceDocument,
  label: string,
): Promise<string> => {
  const folder = opened.folder!;
  let copied = pieceFileText(document);
  let name = await folder.keepCopy(document.directory, document.stem, label, copied);
  for (;;) {
    const ours = pieceFileText(documentFor(opened, pieceId));
    if (ours === copied) break;
    name = await folder.keepCopy(document.directory, document.stem, label, ours);
    copied = ours;
  }
  return name;
};

const recordTheChoice = async (
  opened: Opened,
  pieceId: string,
  document: PieceDocument,
  shown: FileContent,
  found: FileContent | undefined,
  facets: readonly string[] | undefined,
): Promise<void> => {
  const definition = definitionsOf(opened.method).get(document.definition)!;
  // shortcut: a file that is gone is recorded as pending alone, so the write path recreates it; upgrade when the writer can hold that a file is gone.
  const change: PieceWrite =
    found === undefined
      ? { pending: shown.digest }
      : { written: found.digest, pending: found.digest };
  const taken = (project: Project): Project =>
    recorded(
      facets === undefined ? project : putFacets(project, pieceId, definition, facets),
      pieceId,
      change,
    );
  await opened.store.save(taken(opened.project));
  opened.project = taken(opened.project);
  opened.writing!.changed(pieceId);
};

const settlingOf = async (
  opened: Opened,
  pieceId: string,
  label: string,
  choice: 'mine' | 'file',
): Promise<string | undefined> => {
  const writing = opened.writing;
  const folder = opened.folder;
  if (writing === undefined || folder === undefined) return undefined;
  const shown = writing.changeOf(pieceId);
  if (shown === undefined) return undefined;
  const document = documentFor(opened, pieceId);
  if (choice === 'file' && !usableOf(document, shown)) return undefined;

  const copy =
    choice === 'mine'
      ? await folder.keepCopy(document.directory, document.stem, label, shown.blob)
      : await copyEveryVersionOfThePiece(opened, pieceId, document, label);

  const found = await writing.reread(pieceId);
  if (found !== undefined && found.digest !== shown.digest) return undefined;

  const source = found ?? shown;
  const facets = choice === 'file' ? facetsIn(source.text, document) : undefined;
  if (choice === 'file' && facets === undefined) return undefined;

  await recordTheChoice(opened, pieceId, document, shown, found, facets);
  return copy;
};

const settle = (
  opened: Opened,
  pieceId: string,
  choice: 'mine' | 'file',
  label: string,
): Promise<string | undefined> => {
  const running = opened.settling.get(pieceId);
  if (running !== undefined) return running;
  const one = settlingOf(opened, pieceId, label, choice);
  opened.settling.set(pieceId, one);
  return one.finally(() => opened.settling.delete(pieceId));
};

const projectOf = (opened: Opened): OpenProject => ({
  title: opened.project.title,
  root: listed(opened.project, opened.method),
  folder: opened.folder,
  stateOf: (pieceId) => opened.writing?.stateOf(pieceId) ?? 'written',
  settled: () => opened.writing?.settled() ?? Promise.resolve(),

  read: (pieceId) => {
    const found = pieceIn(listed(opened.project, opened.method), pieceId);
    if (found === undefined) throw new Error(`the project has no piece ${pieceId}`);
    return found;
  },

  elaborate: (pieceId, facetId, text) => {
    opened.project = withFacet(opened.project, pieceId, facetId, text);
    opened.writing?.changed(pieceId);
    return opened.store.save(opened.project);
  },

  branch: async (pieceId) => {
    const piece = opened.project.pieces.find(({ id }) => id === pieceId)!;
    const definition = definitionsOf(opened.method).get(piece.definition)!.childDefinition!;
    const id = opened.newId();
    opened.project = withBranch(opened.project, pieceId, definition, id);
    await opened.store.save(opened.project);
    opened.writing?.changed(id);
    return { project: projectOf(opened), added: id };
  },

  changes: () => changedPieces(opened),
  watchChanges: (listener) => opened.writing?.watchChanges(listener) ?? (() => undefined),
  keepMine: (pieceId, label) => settle(opened, pieceId, 'mine', label),
  useTheFiles: (pieceId, label) => settle(opened, pieceId, 'file', label),
});

export const openProject = async (
  method: Method,
  store: ProjectStore,
  newId: () => string = () => crypto.randomUUID(),
  folder?: ProjectFolder,
  timer: Timer = realTimer,
): Promise<OpenProject> => {
  const opened: Opened = {
    method,
    store,
    folder,
    newId,
    settling: new Map(),
    project: (await store.load()) ?? newProject(method, newId),
  };
  if (folder !== undefined) {
    opened.writing = folderWriter({
      method,
      folder,
      project: () => opened.project,
      record: async (change: WriteChange) => {
        opened.project = recorded(opened.project, change.pieceId, change);
        await store.save(opened.project);
      },
      timer,
    });
  }
  const project = projectOf(opened);
  if (opened.writing !== undefined) {
    for (const piece of opened.project.pieces) {
      opened.writing.changed(piece.id);
      opened.writing.observe(piece.id);
    }
  }
  return project;
};

export const startProject = async (
  method: Method,
  store: ProjectStore,
  title: string,
  started: StartedProject,
  newId: () => string = () => crypto.randomUUID(),
  timer: Timer = realTimer,
): Promise<OpenProject> => {
  await store.save({ ...newProject(method, newId, title), folder: started.name });
  return openProject(method, store, newId, started.folder, timer);
};
