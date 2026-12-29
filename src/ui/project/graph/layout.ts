import { childrenOf, drawnAs, shownAncestor, type Entry } from './graph';

export interface Sizes {
  readonly current: number;
  readonly gap: number;
}

export interface Pane {
  readonly width: number;
  readonly middle: number;
}

export const widthOf = (
  entries: readonly Entry[],
  current: string,
  id: string,
  pane: Pane,
  sizes: Sizes,
  cardWidth: (id: string) => number,
): number => {
  if (drawnAs(entries, current, id) === 'current') {
    return Math.min(sizes.current, pane.width - columnOf(pane) - sizes.gap / 2);
  }
  return cardWidth(shownAncestor(entries, current, id).piece.id);
};

export const columnOf = (pane: { readonly width: number }): number => (pane.width < 760 ? 72 : 112);

export const centresOf = (
  entries: readonly Entry[],
  current: string,
  size: (id: string) => { width: number; height: number },
  pane: Pane,
  sizes: Sizes,
): ReadonlyMap<string, { x: number; y: number }> => {
  const centres = new Map<string, { x: number; y: number }>();
  const column = columnOf(pane);
  const placeFrom = (id: string, left: number, top: number): void => {
    const { width, height } = size(id);
    centres.set(id, { x: left + width / 2, y: top + height / 2 });
  };
  const parentId = entries.find((entry) => entry.piece.id === current)?.parentId;
  const top = Math.max(
    pane.middle - size(current).height / 2,
    sizes.gap + (parentId === undefined ? 0 : size(parentId).height),
  );

  placeFrom(current, column, top);
  if (parentId !== undefined) {
    placeFrom(parentId, column, top - sizes.gap - size(parentId).height);
  }

  let left = column;
  for (const child of childrenOf(entries, current)) {
    placeFrom(child.piece.id, left, top + size(current).height + sizes.gap);
    left += size(child.piece.id).width + sizes.gap;
  }

  const siblings = parentId === undefined ? [] : childrenOf(entries, parentId);
  const here = siblings.findIndex((entry) => entry.piece.id === current);
  let before = column - sizes.gap;
  for (const entry of siblings.slice(0, here).reverse()) {
    before -= size(entry.piece.id).width;
    placeFrom(entry.piece.id, before, top);
    before -= sizes.gap;
  }
  let after = column + size(current).width + sizes.gap;
  for (const entry of siblings.slice(here + 1)) {
    placeFrom(entry.piece.id, after, top);
    after += size(entry.piece.id).width + sizes.gap;
  }

  for (const { piece } of entries) {
    if (drawnAs(entries, current, piece.id) !== 'hidden') continue;
    const at = centres.get(shownAncestor(entries, current, piece.id).piece.id);
    if (at !== undefined) centres.set(piece.id, at);
  }

  return centres;
};

export const onScreen = (
  centre: { readonly x: number; readonly y: number },
  size: { readonly width: number; readonly height: number },
  pane: { readonly width: number; readonly height: number },
): boolean =>
  centre.x - size.width / 2 >= 0 &&
  centre.x + size.width / 2 <= pane.width &&
  centre.y - size.height / 2 >= 0 &&
  centre.y + size.height / 2 <= pane.height;

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export const slideFor = (
  box: Box,
  pane: { readonly width: number; readonly height: number },
): number | undefined => {
  const left = Math.min(Math.max(box.x - box.width / 2, 0), pane.width - box.width);
  const at = { x: left + box.width / 2, y: box.y };
  return onScreen(at, { width: box.width, height: box.height }, pane) ? at.x - box.x : undefined;
};

export const clampedShift = (lefts: readonly number[], line: number, shift: number): number =>
  Math.min(line - Math.min(...lefts), Math.max(line - Math.max(...lefts), shift));

export const onTheLine = (lefts: readonly number[], line: number, shift: number): number => {
  const distances = lefts.map((left) => Math.abs(left + shift - line));
  return distances.indexOf(Math.min(...distances));
};
