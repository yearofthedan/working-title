import * as browser from 'vite-plus/test/browser';
import type { Locator } from 'vite-plus/test/browser';
import { partsOfTheFacetLabels } from '../../shared/facet-label/facet-label.page-object';

export const inThePage = (elements: readonly (HTMLElement | SVGElement)[]): HTMLElement[] =>
  elements.filter((element) => element instanceof HTMLElement);

export const partsOf = (card: Locator) => {
  const { label, field, guidance } = partsOfTheFacetLabels(card);
  return {
    card,
    // shortcut: the card's body has no role or name, so it is found by class, until the card marks its facets as a named region.
    facet: card.getByElement('.facet'),
    shown: (sentence: string): Locator => card.getByText(sentence, { exact: true }),
    label: label('One-sentence summary').first(),
    keys: card.getByRole('paragraph', { includeHidden: true }).last(),
    guidance,
    field,
    heading: card.getByRole('heading', { includeHidden: true }),
    headingAt: (level: number): Locator =>
      card.getByRole('heading', { level, includeHidden: true }),
    nameButton: card.getByRole('button', { includeHidden: true }).first(),
    buttons: card.getByRole('button', { includeHidden: true }),
    sentence: field('One-sentence summary'),
    buttonNamed: (name: string): Locator =>
      card.getByRole('button', { name, exact: true, includeHidden: true }),
    fields: card.getByRole('textbox', { includeHidden: true }),
    actions: {
      addAScene: card.getByRole('button', {
        name: 'Add a scene',
        exact: true,
        includeHidden: true,
      }),
      openBeside: card.getByRole('button', {
        name: 'Open beside',
        exact: true,
        includeHidden: true,
      }),
    },
  };
};

export const theCard = (name: string) =>
  partsOf(browser.page.getByRole('group', { name, exact: true, includeHidden: true }));

const headingOf = (card: Element): HTMLElement => {
  const heading = inThePage(
    browser.page.getByRole('heading', { includeHidden: true }).elements(),
  ).find((one) => card.contains(one));
  if (heading === undefined) throw new Error('no heading is drawn on the card');
  return heading;
};

export const nameOf = (card: Element): string => headingOf(card).textContent ?? '';

const visible = (element: Element): boolean => {
  const { display, opacity, visibility } = getComputedStyle(element);
  return (
    display !== 'none' &&
    opacity !== '0' &&
    visibility !== 'hidden' &&
    element.getClientRects().length > 0
  );
};

export const timesDrawn = (card: Element, sentence: string): number =>
  inThePage(browser.page.getByRole('textbox', { includeHidden: true }).elements()).filter(
    (field) =>
      card.contains(field) &&
      field instanceof HTMLTextAreaElement &&
      field.value === sentence &&
      visible(field),
  ).length +
  inThePage(browser.page.getByText(sentence, { exact: true }).elements()).filter(
    (element) => card.contains(element) && visible(element),
  ).length;
