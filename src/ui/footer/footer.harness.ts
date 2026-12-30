import * as browser from 'vite-plus/test/browser';
import type { Locator } from 'vite-plus/test/browser';
import { renderFooter, type FooterHooks } from './footer.dom';

export const mountTheFooter = (hooks: Partial<FooterHooks> = {}): void => {
  const footer = renderFooter({
    helpShown: true,
    folded: false,
    showHelp: () => undefined,
    fold: () => undefined,
    ...hooks,
  });
  document.body.replaceChildren(footer.element);
};

export const aFieldWithTheFocusAboveTheFooter = (): Locator => {
  const field = document.createElement('textarea');
  field.setAttribute('aria-label', 'Prose');
  document.body.prepend(field);
  field.focus();
  return browser.page.getByRole('textbox', { name: 'Prose' });
};
