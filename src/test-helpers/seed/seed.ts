import {
  namingOf,
  type FacetText,
  type Piece,
  type PieceDefinition,
  type Project,
} from '../../domain/project';
import { snowflakeExtended } from '../../methods/snowflake-extended';
import type { Preferences } from '../../ports/preferences';
import type { ProjectStore } from '../../ports/project-store';
import { ids } from './ids';

export type SeededProject = Project;

export interface PieceSeed {
  readonly definition: PieceDefinition;
  readonly facets?: FacetText;
  readonly children?: readonly PieceSeed[];
}

const rootDefinition = snowflakeExtended.rootDefinition;
const beatDefinition = rootDefinition.childDefinition!;
const sceneDefinition = beatDefinition.childDefinition!;

export const story = (...beats: readonly PieceSeed[]): PieceSeed => ({
  definition: rootDefinition,
  children: beats,
});
export const beat = (...scenes: readonly PieceSeed[]): PieceSeed => ({
  definition: beatDefinition,
  children: scenes,
});
export const scene = (overrides: Omit<PieceSeed, 'definition'> = {}): PieceSeed => ({
  definition: sceneDefinition,
  ...overrides,
});

const piecesOf = (
  seed: PieceSeed,
  parent: string | null,
  order: number,
  newId: () => string,
  made: readonly Piece[],
): readonly Piece[] => {
  const { definition, facets = {}, children = [] } = seed;
  const piece: Piece = {
    id: newId(),
    definition: definition.id,
    parent,
    order,
    facets,
    stem: namingOf(made, definition, parent, order).stem,
  };
  const withIt = [...made, piece];
  return [piece, ...children.flatMap((child, at) => piecesOf(child, piece.id, at, newId, withIt))];
};

export const aProject = (root: PieceSeed): SeededProject => ({
  title: '',
  method: snowflakeExtended.name,
  version: snowflakeExtended.version,
  pieces: piecesOf(root, null, 0, ids(), []),
});

export const inMemory = (): ProjectStore => {
  const kept = new Map<string | undefined, Project>();
  let onScreen: { readonly folder: string | undefined } | undefined;
  return {
    load: async () => onScreen && kept.get(onScreen.folder),
    save: async (project) => {
      if (project.folder === undefined && !kept.has(undefined)) onScreen = { folder: undefined };
      kept.set(project.folder, project);
    },
    copyOf: async (folder) => kept.get(folder),
    copies: async () =>
      [...kept].flatMap(([name, { title }]) => (name === undefined ? [] : [{ title, name }])),
    show: async (folder) => {
      onScreen = { folder };
    },
    close: async () => {
      onScreen = undefined;
    },
    claim: async () => ({ taken: new Promise<void>(() => undefined) }),
    refusedTheSave: () => false,
  };
};

export const preferencesInMemory = (): Preferences => {
  let kept: ReturnType<Preferences['read']> = { helpShown: true, actionsFolded: false };
  return {
    read: () => kept,
    save: (changed) => {
      kept = { ...kept, ...changed };
    },
  };
};
