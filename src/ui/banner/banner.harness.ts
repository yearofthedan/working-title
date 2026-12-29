import { renderBanner, type Banner } from './banner.dom';

export const mountTheBanner = (): Banner => {
  const banner = renderBanner();
  document.body.replaceChildren(banner.element);
  return banner;
};

export const aNoticeSaying = (words: string): HTMLElement => {
  const element = document.createElement('p');
  element.textContent = words;
  return element;
};
