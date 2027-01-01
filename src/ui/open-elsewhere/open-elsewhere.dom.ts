import { html } from '../toolkit/markup/lit';
import { rootOf } from '../toolkit/markup/render-template.dom';
import { strings } from '../toolkit/strings/strings';

export interface OpenElsewhereHooks {
  readonly title: string;
  readonly useItHere: () => void;
}

export interface OpenElsewhere {
  readonly element: HTMLElement;
  focus(): void;
}

export const renderOpenElsewhere = ({ title, useItHere }: OpenElsewhereHooks): OpenElsewhere => {
  const words = strings.openElsewhere;
  const element = rootOf(
    html`<p class="open-elsewhere">
      <span id="open-elsewhere-notice">${words.notice(title)}</span>
      <button type="button" aria-describedby="open-elsewhere-notice">${words.useItHere}</button>
    </p>`,
    HTMLParagraphElement,
  );
  const button = element.querySelector('button')!;
  button.addEventListener('click', () => useItHere());
  return { element, focus: () => button.focus() };
};
