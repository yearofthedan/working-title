import {
  definitionsOf,
  isStem,
  nameOf,
  namingOf,
  type FacetText,
  type Method,
  type Piece,
  type PieceDefinition,
  type Project,
} from '../../domain/project';
import type { ProjectFolder } from '../../ports/projects-folder';
import { pieceRead, type PieceHeader } from '../../ports/piece-file';

export interface FolderFile {
  readonly directory: string;
  readonly name: string;
  readonly blob: Blob;
}

export interface FolderContents {
  readonly name: string;
  readonly title: string;
  readonly method: string;
  readonly version: number | undefined;
  readonly files: readonly FolderFile[];
}

export interface HeldProject extends FolderContents {
  readonly folder: ProjectFolder;
}

export interface Rehomed {
  readonly name: string;
  readonly children: number;
  readonly childLabel: string;
  readonly childPlural: string;
  readonly lostLabel: string;
}

export interface Restored {
  readonly project: Project;
  readonly unopened: readonly string[];
  readonly rehomed: readonly Rehomed[];
}

interface Candidate {
  readonly path: string;
  readonly stem: string;
  readonly header: PieceHeader;
  readonly definition: PieceDefinition;
  readonly facets: FacetText | undefined;
  readonly digest: string;
}

interface Placed {
  readonly id: string;
  readonly definition: PieceDefinition;
  readonly parent: string | null;
  readonly order: number;
  readonly fresh: boolean;
  readonly stem?: string;
  readonly facets: FacetText;
  readonly written?: string;
  rehomed: number;
}

interface Shape {
  readonly definitions: ReadonlyMap<string, PieceDefinition>;
  readonly root: PieceDefinition;
  readonly above: ReadonlyMap<string, PieceDefinition>;
}

const pathOf = (file: FolderFile): string => `${file.directory}/${file.name}`;

const stemOf = (name: string): string => name.replace(/\.md$/, '');

const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isACopy = (labels: readonly string[], stem: string): boolean =>
  labels.some((label) => new RegExp(`^.+ \\(${escaped(label)}\\)(?: \\d+)?$`).test(stem));

const shapeOf = (method: Method): Shape => {
  const definitions = definitionsOf(method);
  const above = new Map<string, PieceDefinition>();
  for (const definition of definitions.values()) {
    if (definition.childDefinition !== undefined)
      above.set(definition.childDefinition.id, definition);
  }
  return { definitions, root: method.rootDefinition, above };
};

const depthOf = (shape: Shape, definition: PieceDefinition): number => {
  const parent = shape.above.get(definition.id);
  return parent === undefined ? 0 : 1 + depthOf(shape, parent);
};

const facetTextOf = (definition: PieceDefinition, texts: readonly string[]): FacetText =>
  Object.fromEntries(definition.facets.map(({ id }, at) => [id, texts[at] ?? '']));

const candidateOf = async (
  shape: Shape,
  file: FolderFile,
  definition: PieceDefinition,
): Promise<Candidate | undefined> => {
  const stem = stemOf(file.name);
  const labels = definition.facets.map(({ label }) => label);
  const read = await pieceRead(file.blob, file.directory, stem, labels);
  if (read === undefined || read.header.definition !== definition.id || !isStem(stem)) {
    return undefined;
  }
  if ((definition.id === shape.root.id) !== (read.header.parent === null)) return undefined;
  return {
    path: pathOf(file),
    stem,
    header: read.header,
    definition,
    facets: read.facets === undefined ? undefined : facetTextOf(definition, read.facets),
    digest: read.digest,
  };
};

const byFolderThenName = (one: FolderFile, other: FolderFile): number =>
  one.directory.localeCompare(other.directory) ||
  stemOf(one.name).localeCompare(stemOf(other.name));

const candidatesIn = async (
  shape: Shape,
  held: FolderContents,
  copyLabels: readonly string[],
): Promise<{ readonly candidates: Candidate[]; readonly unopened: string[] }> => {
  const candidates: Candidate[] = [];
  const unopened: string[] = [];
  for (const file of [...held.files].sort(byFolderThenName)) {
    const definition = shape.definitions.get(file.directory);
    if (definition === undefined || !file.name.endsWith('.md')) continue;
    if (isACopy(copyLabels, stemOf(file.name))) continue;
    const candidate = await candidateOf(shape, file, definition);
    if (candidate === undefined) unopened.push(pathOf(file));
    else candidates.push(candidate);
  }
  candidates.sort(
    (one, other) => depthOf(shape, one.definition) - depthOf(shape, other.definition),
  );
  return { candidates, unopened };
};

const placedOf = (candidate: Candidate, parent: string | null): Placed => ({
  id: candidate.header.id,
  definition: candidate.definition,
  parent,
  order: candidate.header.order,
  fresh: false,
  stem: candidate.stem,
  facets: candidate.facets ?? {},
  ...(candidate.facets === undefined ? {} : { written: candidate.digest }),
  rehomed: 0,
});

const aFreshPiece = (definition: PieceDefinition, id: string, parent: string | null): Placed => ({
  id,
  definition,
  parent,
  order: 0,
  fresh: true,
  facets: {},
  rehomed: 0,
});

const theStory = (
  shape: Shape,
  stories: readonly Candidate[],
  unopened: string[],
  newId: () => string,
): Placed => {
  const [found, ...others] = stories;
  for (const other of others) unopened.push(other.path);
  return found === undefined ? aFreshPiece(shape.root, newId(), null) : placedOf(found, null);
};

const freshParents = (
  shape: Shape,
  story: Placed,
  placed: Map<string, Placed>,
  newId: () => string,
): ((lost: string, definition: PieceDefinition) => Placed) => {
  const freshFor = new Map<string, Placed>();
  const aFreshParent = (lost: string, definition: PieceDefinition): Placed => {
    const known = freshFor.get(lost);
    if (known !== undefined) return known;
    const parentDefinition = shape.above.get(definition.id)!;
    const parent =
      parentDefinition.id === shape.root.id
        ? story
        : aFreshParent(`${lost} ${parentDefinition.id}`, parentDefinition);
    const fresh = aFreshPiece(definition, newId(), parent.id);
    freshFor.set(lost, fresh);
    placed.set(fresh.id, fresh);
    return fresh;
  };
  return aFreshParent;
};

const placing = (
  shape: Shape,
  candidates: readonly Candidate[],
  unopened: string[],
  newId: () => string,
): { readonly story: Placed; readonly placed: ReadonlyMap<string, Placed> } => {
  const isAStory = ({ definition }: Candidate): boolean => definition.id === shape.root.id;
  const story = theStory(shape, candidates.filter(isAStory), unopened, newId);
  const placed = new Map<string, Placed>([[story.id, story]]);
  const aFreshParent = freshParents(shape, story, placed, newId);

  const homeOf = (candidate: Candidate): Placed | undefined => {
    if (placed.has(candidate.header.id)) return undefined;
    const parentDefinition = shape.above.get(candidate.definition.id)!;
    if (parentDefinition.id === shape.root.id) return story;
    const parent = placed.get(candidate.header.parent!);
    if (parent === undefined) {
      const fresh = aFreshParent(candidate.header.parent!, parentDefinition);
      fresh.rehomed += 1;
      return fresh;
    }
    return parent.definition.id === parentDefinition.id ? parent : undefined;
  };

  for (const candidate of candidates.filter((each) => !isAStory(each))) {
    const home = homeOf(candidate);
    if (home === undefined) unopened.push(candidate.path);
    else placed.set(candidate.header.id, placedOf(candidate, home.id));
  }
  return { story, placed };
};

const inOrder = (one: Placed, other: Placed): number =>
  Number(one.fresh) - Number(other.fresh) ||
  one.order - other.order ||
  (one.stem ?? '').localeCompare(other.stem ?? '');

const stemsTakenIn = (files: readonly FolderFile[]): readonly Piece[] =>
  files.map(({ directory, name }) => ({
    id: '',
    definition: directory,
    parent: null,
    order: 0,
    facets: {},
    stem: stemOf(name),
  }));

const rehomedIn = (piece: Placed, at: number): readonly Rehomed[] => {
  const child = piece.definition.childDefinition;
  if (piece.rehomed === 0 || child === undefined) return [];
  return [
    {
      name: nameOf(piece.definition, piece.parent, at),
      children: piece.rehomed,
      childLabel: child.label,
      childPlural: child.plural ?? child.label,
      lostLabel: piece.definition.label,
    },
  ];
};

const piecesOf = (
  story: Placed,
  placed: ReadonlyMap<string, Placed>,
  files: readonly FolderFile[],
): { readonly pieces: readonly Piece[]; readonly rehomed: readonly Rehomed[] } => {
  const pieces: Piece[] = [];
  const rehomed: Rehomed[] = [];
  const taken = stemsTakenIn(files);
  const addUnder = (piece: Placed, at: number): void => {
    const named = (): string =>
      namingOf([...pieces, ...taken], piece.definition, piece.parent, at).stem;
    pieces.push({
      id: piece.id,
      definition: piece.definition.id,
      parent: piece.parent,
      order: at,
      facets: piece.facets,
      stem: piece.stem ?? named(),
      ...(piece.written === undefined ? {} : { written: piece.written }),
    });
    rehomed.push(...rehomedIn(piece, at));
    const children = [...placed.values()].filter(({ parent }) => parent === piece.id).sort(inOrder);
    for (const [index, each] of children.entries()) addUnder(each, index);
  };
  addUnder(story, 0);
  return { pieces, rehomed };
};

export const unheldIn = async (
  method: Method,
  project: Project,
  held: FolderContents,
  copyLabels: readonly string[],
): Promise<readonly string[]> => {
  const { candidates, unopened } = await candidatesIn(shapeOf(method), held, copyLabels);
  const pathsHeld = new Map(
    project.pieces.map(({ id, definition, stem }) => [`${definition}/${stem}.md`, id]),
  );
  return [
    ...unopened.filter((path) => !pathsHeld.has(path)),
    ...candidates.flatMap(({ path, header }) => (pathsHeld.get(path) === header.id ? [] : [path])),
  ].sort((one, other) => one.localeCompare(other));
};

export const restoredFrom = async (
  method: Method,
  held: FolderContents,
  copyLabels: readonly string[],
  newId: () => string,
): Promise<Restored | undefined> => {
  if (held.method !== method.name) return undefined;
  const shape = shapeOf(method);
  const { candidates, unopened } = await candidatesIn(shape, held, copyLabels);
  const { story, placed } = placing(shape, candidates, unopened, newId);
  const { pieces, rehomed } = piecesOf(story, placed, held.files);
  return {
    project: {
      title: held.title,
      method: method.name,
      version: held.version ?? method.version,
      folder: held.name,
      pieces,
    },
    unopened: unopened.sort((one, other) => one.localeCompare(other)),
    rehomed,
  };
};
