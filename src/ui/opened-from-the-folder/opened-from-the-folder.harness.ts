import { renderOpenedFromTheFolder } from './opened-from-the-folder.dom';

export const mountOpenedFromTheFolder = (
  ...opened: Parameters<typeof renderOpenedFromTheFolder>
): void => {
  document.body.replaceChildren(renderOpenedFromTheFolder(...opened)!);
};
