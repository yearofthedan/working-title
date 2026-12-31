import * as browser from 'vite-plus/test/browser';
import type { Locator } from 'vite-plus/test/browser';

export const partsOfTheFacetLabels = (within: Locator) => ({
  label: (name: string): Locator => within.getByText(name, { exact: true }),
  field: (label: string): Locator => within.getByLabelText(label, { exact: true }),
  guidance: (line: string): Locator => within.getByText(line, { exact: true }),
  everyGuidance: within.getByElement('.help'),
});

export const theFacetLabel = () =>
  partsOfTheFacetLabels(browser.page.getByRole('main', { includeHidden: true }));
