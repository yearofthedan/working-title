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
  type Project,
} from '../domain/project';
import type { ProjectStore } from '../ports/project-store';
import { folderWriter, type PieceState, type Timer, type WriteChange } from './folder-writer';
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

export const openProject = async (
  method: Method,
  store: ProjectStore,
  newId: () => string = () => crypto.randomUUID(),
  folder?: ProjectFolder,
  timer: Timer = realTimer,
): Promise<OpenProject> => {
  let project = (await store.load()) ?? newProject(method, newId);
  const save = () => store.save(project);
  const writing =
    folder === undefined
      ? undefined
      : folderWriter({
          method,
          folder,
          project: () => project,
          record: async (change: WriteChange) => {
            project = recorded(project, change.pieceId, change);
            await save();
          },
          timer,
        });

  const projectOf = (): OpenProject => ({
    title: project.title,
    root: listed(project, method),
    folder,
    stateOf: (pieceId) => writing?.stateOf(pieceId) ?? 'written',
    settled: () => writing?.settled() ?? Promise.resolve(),

    read: (pieceId) => {
      const found = pieceIn(listed(project, method), pieceId);
      if (found === undefined) throw new Error(`the project has no piece ${pieceId}`);
      return found;
    },

    elaborate: (pieceId, facetId, text) => {
      project = withFacet(project, pieceId, facetId, text);
      writing?.changed(pieceId);
      return save();
    },

    branch: async (pieceId) => {
      const piece = project.pieces.find(({ id }) => id === pieceId)!;
      const definition = definitionsOf(method).get(piece.definition)!.childDefinition!;
      const id = newId();
      project = withBranch(project, pieceId, definition, id);
      await save();
      writing?.changed(id);
      return { project: projectOf(), added: id };
    },
  });

  const opened = projectOf();
  if (writing !== undefined) {
    for (const piece of project.pieces) writing.changed(piece.id);
  }
  return opened;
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
