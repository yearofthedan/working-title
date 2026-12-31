import * as browser from 'vite-plus/test/browser';
import type { Locator } from 'vite-plus/test/browser';
import { partsOfTheChangedFile } from './changed-file/changed-file.page-object';

export const thePanelOn = (name: string) => {
  const panel = browser.page.getByRole('complementary', { name, exact: true, includeHidden: true });
  return {
    panel,
    name: panel.getByRole('heading', { level: 2, includeHidden: true }),
    actions: {
      close: panel.getByRole('button', { name: 'Close', exact: true, includeHidden: true }),
    },
    guidance: (line: string): Locator => panel.getByText(line, { exact: true }),
    everyGuidance: panel.getByElement('.help'),
    label: (name: string): Locator => panel.getByText(name, { exact: true }),
    field: (label: string): Locator => panel.getByLabelText(label, { exact: true }),
    changedFile: partsOfTheChangedFile(panel.getByElement('.changed-file')),
  };
};

export const theFieldOutsideThePanel = (label: string): Locator =>
  browser.page.getByRole('textbox', { name: label, exact: true });

export const onTheNextPress = (run: () => void): void => {
  document.addEventListener('pointerdown', run, { once: true });
};

export const theNextReleaseIsLostToAMenu = (): void => {
  window.addEventListener(
    'pointerup',
    (event) => {
      event.stopPropagation();
      event.target?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }));
    },
    { capture: true, once: true },
  );
};

export const releasesAndMenusSeenOnThePage = (): {
  readonly seen: readonly string[];
  stop(): void;
} => {
  const seen: string[] = [];
  const listener = (event: Event): void => {
    seen.push(event.type);
  };
  const stopping = new AbortController();
  for (const type of ['pointerup', 'contextmenu'])
    window.addEventListener(type, listener, { capture: true, signal: stopping.signal });
  return { seen, stop: () => stopping.abort() };
};

export const keysHeardOnThePage = (): { readonly keys: readonly string[]; stop(): void } => {
  const keys: string[] = [];
  const listener = (event: KeyboardEvent): void => {
    keys.push(event.key);
  };
  document.addEventListener('keydown', listener);
  return { keys, stop: () => document.removeEventListener('keydown', listener) };
};
