import { renderMissingFolder, type MissingFolder } from './missing-folder.dom';

export const mountTheMissingFolder = (missing: MissingFolder): void => {
  document.body.replaceChildren(renderMissingFolder(missing));
};
