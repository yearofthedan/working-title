import { renderOpenElsewhere, type OpenElsewhereHooks } from './open-elsewhere.dom';

export const mountTheOpenElsewhere = (hooks: OpenElsewhereHooks): void => {
  document.body.replaceChildren(renderOpenElsewhere(hooks).element);
};
