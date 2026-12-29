import { html } from '../markup/lit';
import { rootOf } from '../markup/render-template.dom';

export type Notice = 'missingFolder' | 'notConnected' | 'changes' | 'leftOut' | 'newVersion';

export interface Banner {
  readonly element: HTMLElement;
  show(notice: Notice, content: HTMLElement | undefined): void;
}

export const renderBanner = (): Banner => {
  const element = rootOf(
    html`<div class="banner">
      <div data-notice="missingFolder"></div>
      <div data-notice="notConnected"></div>
      <div data-notice="changes"></div>
      <div data-notice="leftOut"></div>
      <div data-notice="newVersion"></div>
    </div>`,
    HTMLDivElement,
  );
  return {
    element,
    show: (notice, content) => {
      const slot = element.querySelector(`[data-notice="${notice}"]`)!;
      slot.replaceChildren(...(content === undefined ? [] : [content]));
    },
  };
};
