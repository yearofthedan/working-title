import * as browser from 'vite-plus/test/browser';
import type { Locator } from 'vite-plus/test/browser';
import { renderAppActions, type AppActionsHooks } from './app-actions.dom';

export const mountTheActions = (hooks: Partial<AppActionsHooks> = {}): void => {
  const appActions = renderAppActions({
    helpShown: true,
    folded: false,
    showHelp: () => undefined,
    fold: () => undefined,
    ...hooks,
  });
  document.body.replaceChildren(appActions.element);
};

export const aFieldWithTheFocusAboveTheActions = (): Locator => {
  const field = document.createElement('textarea');
  field.setAttribute('aria-label', 'Prose');
  document.body.prepend(field);
  field.focus();
  return browser.page.getByRole('textbox', { name: 'Prose' });
};
