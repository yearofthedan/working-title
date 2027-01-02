import type { PieceView } from '../../../application/project/project';
import { strings } from '../../toolkit/strings/strings';

export interface Entry {
  readonly piece: PieceView;
  readonly level: number;
  readonly parentId?: string;
}

const entryOf = (entries: readonly Entry[], id: string | undefined): Entry | undefined =>
  entries.find((entry) => entry.piece.id === id);

export const treeOf = (root: PieceView, level = 0, parentId?: string): readonly Entry[] => [
  { piece: root, level, parentId },
  ...root.children.flatMap((child) => treeOf(child, level + 1, root.id)),
];

export const childrenOf = (entries: readonly Entry[], id: string | undefined): readonly Entry[] =>
  entries.filter((entry) => entry.parentId === id);

export type Look = 'current' | 'card' | 'hidden';

export const drawnAs = (entries: readonly Entry[], current: string, id: string): Look => {
  const parent = entryOf(entries, current)!.parentId;
  if (id === current) return 'current';
  const own = entryOf(entries, id)!.parentId;
  if (id === parent || own === current || own === parent) return 'card';
  return 'hidden';
};

export const shownAncestor = (entries: readonly Entry[], current: string, id: string): Entry => {
  let entry = entryOf(entries, id)!;
  while (drawnAs(entries, current, entry.piece.id) === 'hidden' && entry.parentId !== undefined) {
    entry = entryOf(entries, entry.parentId)!;
  }
  return entry;
};

export interface Row {
  readonly ids: readonly string[];
  readonly named: string;
  readonly under?: string;
  readonly label: string;
  readonly level: number;
}

export const nameOfRow = (row: Row): string =>
  row.under === undefined ? row.named : strings.graph.namedUnder(row.named, row.under);

const namingOf = (piece: PieceView): string => piece.plural ?? piece.name;

const labelOf = (entry: Entry, parent: Entry | undefined): string =>
  entry.level === 0
    ? strings.graph.storyOverview
    : entry.level === 1
      ? namingOf(entry.piece)
      : strings.graph.namedUnder(namingOf(entry.piece), parent!.piece.name);

export const rowsAround = (entries: readonly Entry[], current: string): readonly Row[] => {
  const entry = entryOf(entries, current);
  if (entry === undefined) return [];

  const rows: Row[] = [];
  const parent = entryOf(entries, entry.parentId);
  const grandparent = entryOf(entries, parent?.parentId);

  if (parent !== undefined) {
    rows.push({
      ids: [parent.piece.id],
      named: parent.piece.name,
      label: labelOf(parent, grandparent),
      level: parent.level,
    });
  }

  const siblings = parent === undefined ? [entry] : childrenOf(entries, parent.piece.id);
  const naming = namingOf(entry.piece);
  rows.push({
    ids: siblings.map((sibling) => sibling.piece.id),
    named: naming,
    ...(parent === undefined ? {} : { under: parent.piece.name }),
    label: labelOf(entry, parent),
    level: entry.level,
  });

  const children = childrenOf(entries, current);
  const first = children.at(0);
  if (first !== undefined) {
    rows.push({
      ids: children.map((child) => child.piece.id),
      named: namingOf(first.piece),
      under: entry.piece.name,
      label: labelOf(first, entry),
      level: first.level,
    });
  }

  return rows;
};

export const rowStop = (row: Row, showable: ReadonlySet<string>): string | undefined =>
  row.ids.find((id) => showable.has(id));

export const along = (row: Row, from: string, where: 'left' | 'right'): string | undefined => {
  const at = row.ids.indexOf(from);
  if (at === -1) return undefined;
  const rest = where === 'left' ? row.ids.slice(0, at).reverse() : row.ids.slice(at + 1);
  return rest.at(0);
};

export const moveFrom = (
  entries: readonly Entry[],
  current: string,
  where: 'up' | 'down' | 'left' | 'right',
  lastVisited: ReadonlyMap<string, string>,
): string | undefined => {
  const parent = entryOf(entries, current)?.parentId;
  if (where === 'up') return parent;
  if (where === 'down') {
    const children = childrenOf(entries, current);
    const last = lastVisited.get(current);
    return (children.find((entry) => entry.piece.id === last) ?? children.at(0))?.piece.id;
  }
  const siblings = childrenOf(entries, parent);
  const here = siblings.findIndex((entry) => entry.piece.id === current);
  return siblings[here + (where === 'left' ? -1 : 1)]?.piece.id;
};

export const pathTo = (entries: readonly Entry[], id: string): readonly Entry[] => {
  const path: Entry[] = [];
  let entry = entryOf(entries, id);
  while (entry !== undefined) {
    path.unshift(entry);
    entry = entryOf(entries, entry.parentId);
  }
  return path;
};
