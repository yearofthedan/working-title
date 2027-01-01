import { folderNameFor } from './folder-name';

export interface FacetDefinition {
  readonly id: string;
  readonly label: string;
  readonly shortName?: string;
  readonly long?: boolean;
  readonly addedLater?: boolean;
  readonly guidance?: string;
}

export interface PieceDefinition {
  readonly id: string;
  readonly label: string;
  readonly plural?: string;
  readonly facets: readonly FacetDefinition[];
  readonly childDefinition?: PieceDefinition;
}

export interface Method {
  readonly name: string;
  readonly version: number;
  readonly rootDefinition: PieceDefinition;
}

export interface FacetText {
  readonly [facetId: string]: string;
}

export interface Piece {
  readonly id: string;
  readonly definition: string;
  readonly parent: string | null;
  readonly order: number;
  readonly facets: FacetText;
  readonly stem: string;
  readonly written?: string;
  readonly pending?: string;
}

export interface PieceWrite {
  readonly pending?: string;
  readonly written?: string;
}

export interface Project {
  readonly title: string;
  readonly method: string;
  readonly version: number;
  readonly folder?: string;
  readonly pieces: readonly Piece[];
}

export const isTheSameProject = (
  one: Pick<Project, 'title' | 'method'>,
  other: Pick<Project, 'title' | 'method'>,
): boolean => one.title === other.title && one.method === other.method;

export const nameOf = (definition: PieceDefinition, parent: string | null, at: number): string =>
  parent === null ? definition.label : `${definition.label} ${at + 1}`;

export const definitionsOf = (method: Method): ReadonlyMap<string, PieceDefinition> => {
  const withChildren = (definition: PieceDefinition): readonly PieceDefinition[] =>
    definition.childDefinition === undefined
      ? [definition]
      : [definition, ...withChildren(definition.childDefinition)];
  return new Map(
    withChildren(method.rootDefinition).map((definition): [string, PieceDefinition] => [
      definition.id,
      definition,
    ]),
  );
};

const longestStem = 255;

const stemBytes = (name: string): number => new TextEncoder().encode(name).length;

export const isStem = (stem: string): boolean =>
  stem === folderNameFor(stem) && stemBytes(stem) <= longestStem;

const normalised = (name: string): string => name.normalize('NFC').toLowerCase();

const stemWithinCap = (name: string, suffix: string): string => {
  let kept = name;
  while (stemBytes(folderNameFor(kept) + suffix) > longestStem) kept = kept.slice(0, -1);
  return folderNameFor(kept) + suffix;
};

const freeStem = (pieces: readonly Piece[], definition: PieceDefinition, name: string): string => {
  const taken = new Set(
    pieces
      .filter((piece) => piece.definition === definition.id)
      .map((piece) => normalised(piece.stem)),
  );
  for (let number = 1; ; number += 1) {
    const stem = stemWithinCap(name, number === 1 ? '' : ` (${number})`);
    if (!taken.has(normalised(stem))) return stem;
  }
};

export const namingOf = (
  pieces: readonly Piece[],
  definition: PieceDefinition,
  parent: string | null,
  at: number,
): { readonly name: string; readonly stem: string } => {
  const name = nameOf(definition, parent, at);
  return { name, stem: freeStem(pieces, definition, folderNameFor(name)) };
};

const withPiece = (
  project: Project,
  parent: string | null,
  definition: PieceDefinition,
  id: string,
): Project => {
  const order = project.pieces.filter((piece) => piece.parent === parent).length;
  return {
    ...project,
    pieces: [
      ...project.pieces,
      {
        id,
        definition: definition.id,
        parent,
        order,
        facets: {},
        stem: namingOf(project.pieces, definition, parent, order).stem,
      },
    ],
  };
};

export const newProject = (method: Method, newId: () => string, title = ''): Project =>
  withPiece(
    { title, method: method.name, version: method.version, pieces: [] },
    null,
    method.rootDefinition,
    newId(),
  );

export const branch = (
  project: Project,
  parentId: string,
  definition: PieceDefinition,
  id: string,
): Project => withPiece(project, parentId, definition, id);

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null;

const isFacetText = (value: unknown): value is FacetText =>
  isRecord(value) && Object.values(value).every((text) => typeof text === 'string');

// shortcut: the method and version a stored value names are not compared, until #2 acts on them.
export const isProject = (value: unknown): value is Project => {
  if (!isRecord(value)) return false;
  const { method, version, pieces, title } = value;
  if (typeof method !== 'string' || typeof version !== 'number') return false;
  if (typeof title !== 'string') return false;
  if ('folder' in value && typeof value['folder'] !== 'string') return false;
  if (!Array.isArray(pieces)) return false;
  return pieces.every(
    (piece: Piece) =>
      typeof piece?.id === 'string' &&
      typeof piece.definition === 'string' &&
      typeof piece.stem === 'string' &&
      isStem(piece.stem) &&
      isFacetText(piece.facets) &&
      (piece.written === undefined || typeof piece.written === 'string') &&
      (piece.pending === undefined || typeof piece.pending === 'string'),
  );
};

export const elaborate = (
  project: Project,
  pieceId: string,
  facetId: string,
  text: string,
): Project => ({
  ...project,
  pieces: project.pieces.map((piece) =>
    piece.id === pieceId ? { ...piece, facets: { ...piece.facets, [facetId]: text } } : piece,
  ),
});

export const recorded = (project: Project, pieceId: string, write: PieceWrite): Project => ({
  ...project,
  pieces: project.pieces.map((piece) =>
    piece.id === pieceId
      ? {
          ...piece,
          ...(write.pending === undefined ? {} : { pending: write.pending }),
          ...(write.written === undefined ? {} : { written: write.written }),
        }
      : piece,
  ),
});
