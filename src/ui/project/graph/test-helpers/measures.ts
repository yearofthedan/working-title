import { expect } from 'vite-plus/test';
import * as browser from 'vite-plus/test/browser';
import type { Locator } from 'vite-plus/test/browser';
import { boxOf } from '../../test-helpers/measures';
import { nameOf } from '../card/card.page-object';
import { everyCard } from '../graph.page-object';

export const middleOf = (element: Element): number => {
  const { top, height } = element.getBoundingClientRect();
  return top + height / 2;
};

export const fromTheLeft = (element: Element): number =>
  element.getBoundingClientRect().left -
  browser.page.getByRole('main').element().getBoundingClientRect().left;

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

export const inMain = (part: Locator): boolean => insideMain(part.element());

export const boxes = (): readonly string[] =>
  everyCard().map((card) => `${nameOf(card)} ${boxOf(card)}`);

export const offScreenFocus = (): string[] => {
  const card = everyCard().find((one) => one.contains(document.activeElement));
  return card === undefined || insideMain(card) ? [] : [nameOf(card)];
};

export const expectRingDrawn = async (part: Locator): Promise<void> => {
  await expect.element(part).toHaveFocus();
  await expect
    .element(part.getByElement('legend'))
    .toHaveStyle({ borderTopColor: 'rgb(47, 95, 168)' });
};
