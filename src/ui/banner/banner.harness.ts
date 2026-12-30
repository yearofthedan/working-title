import { renderBanner, type Banner } from './banner.dom';

export const mountTheBanner = (): Banner => {
  const banner = renderBanner();
  document.body.replaceChildren(banner.element);
  return banner;
};

export interface StagedNotice {
  readonly element: HTMLElement;
  readonly says: (words: string) => void;
  readonly takesTheFocus: () => void;
}

export const aNoticeSaying = (words: string): StagedNotice => {
  const element = document.createElement('p');
  element.tabIndex = -1;
  element.textContent = words;
  return {
    element,
    says: (next) => {
      element.textContent = next;
    },
    takesTheFocus: () => element.focus(),
  };
};
