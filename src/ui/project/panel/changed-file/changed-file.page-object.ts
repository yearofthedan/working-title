import * as browser from 'vite-plus/test/browser';
import type { Locator } from 'vite-plus/test/browser';

export const partsOfTheChangedFile = (block: Locator) => ({
  block,
  heading: block.getByRole('heading', { includeHidden: true }),
  fileText: block.getByRole('group', { name: 'In your folder', includeHidden: true }),
  bold: block.getByElement('b'),
  fields: block.getByRole('textbox', { includeHidden: true }),
  actions: {
    keepMine: block.getByRole('button', { name: 'Keep mine', includeHidden: true }),
    useTheFiles: block.getByRole('button', { name: 'Use the file’s', includeHidden: true }),
  },
  message: block.getByRole('status', { includeHidden: true }),
  failure: block.getByRole('alert', { includeHidden: true }),
});

export const theChangedFile = () =>
  partsOfTheChangedFile(browser.page.getByElement('.changed-file'));
