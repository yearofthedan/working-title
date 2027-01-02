import { expect } from 'vite-plus/test';
import * as browser from 'vite-plus/test/browser';
import type { Locator } from 'vite-plus/test/browser';
import type { Point } from '../../../../test-helpers/drivers/driver';
import { boxOf } from '../../test-helpers/measures';
import { nameOf } from '../card/card.page-object';
import { everyCard, everyLabel } from '../graph.page-object';

export const middleOf = (element: Element): number => {
  const { top, height } = element.getBoundingClientRect();
  return top + height / 2;
};

export const labelsDrawn = (): ReadonlyMap<string, DOMRect> =>
  new Map(everyLabel().map((label) => [label.textContent ?? '', label.getBoundingClientRect()]));

export const movesOfLabels = (
  before: ReadonlyMap<string, DOMRect>,
  now: ReadonlyMap<string, DOMRect>,
): readonly string[] =>
  [...now].flatMap(([words, box]) => {
    const was = before.get(words);
    if (was === undefined) return [];
    return Math.max(Math.abs(box.left - was.left), Math.abs(box.top - was.top)) > 1 ? [words] : [];
  });

export const fromTheLeft = (element: Element): number =>
  element.getBoundingClientRect().left -
  browser.page.getByRole('main').element().getBoundingClientRect().left;

export const textFromTheLeft = (element: Element): number => {
  const range = document.createRange();
  range.selectNodeContents(element);
  return (
    range.getBoundingClientRect().left -
    browser.page.getByRole('main').element().getBoundingClientRect().left
  );
};

export const showsAllItsText = (field: Element): boolean =>
  field.clientHeight >= field.scrollHeight - 1;

export const centreOf = (part: Locator): number => {
  const { left, width } = part.element().getBoundingClientRect();
  return left + width / 2;
};

const insideMain = (element: Element): boolean => {
  const box = element.getBoundingClientRect();
  const pane = browser.page.getByRole('main').element().getBoundingClientRect();
  return (
    box.left >= pane.left &&
    box.right <= pane.right &&
    box.top >= pane.top &&
    box.bottom <= pane.bottom
  );
};

export const pointOn = (words: Locator, letter: number, within: Locator): Point => {
  const range = document.createRange();
  const text = [...words.element().childNodes].find((node) => node instanceof Text)!;
  range.setStart(text, letter);
  range.setEnd(text, letter + 1);
  const { left, top, height } = range.getBoundingClientRect();
  const from = within.element().getBoundingClientRect();
  return { x: left + 1 - from.left, y: top + height / 2 - from.top };
};

export const inMain = (part: Locator): boolean => insideMain(part.element());

export const boxes = (): readonly string[] =>
  everyCard().map((card) => `${nameOf(card)} ${boxOf(card)}`);

export const offScreenFocus = (): string[] => {
  const card = everyCard().find((one) => one.contains(document.activeElement));
  return card === undefined || insideMain(card) ? [] : [nameOf(card)];
};

const theFocusColour = 'rgb(47, 95, 168)';

export const expectRingOnTheEdgeOf = async (part: Locator): Promise<void> => {
  const legend = part.getByElement('legend');
  const facet = part.getByElement('.facet');
  await expect.element(legend).toHaveStyle({ borderTopColor: theFocusColour });
  await expect.element(facet).toHaveStyle({ borderTopColor: theFocusColour });
  expect(getComputedStyle(legend.element()).boxShadow).toContain(theFocusColour);
  expect(getComputedStyle(facet.element()).boxShadow).toContain(theFocusColour);
};

export const expectRingDrawn = async (part: Locator): Promise<void> => {
  await expect.element(part).toHaveFocus();
  await expectRingOnTheEdgeOf(part);
};
