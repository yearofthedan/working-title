import { html, render } from '../markup/lit';
import { rootOf } from '../markup/render-template.dom';
import { strings } from '../strings/strings';

export interface NewVersion {
  readonly waiting: Promise<void>;
  reload(): void;
}

export const renderNotification = (newVersion: NewVersion): HTMLElement => {
  const { newVersionIsReady, reload } = strings.notification;
  const element = rootOf(html`<p role="status"></p>`, HTMLParagraphElement);
  void newVersion.waiting.then(() => {
    render(html`${newVersionIsReady} <button type="button">${reload}</button>`, element);
    element.querySelector('button')!.addEventListener('click', () => newVersion.reload());
  });
  return element;
};
