import { html, nothing, render } from '../toolkit/markup/lit';
import { rootOf } from '../toolkit/markup/render-template.dom';
import { strings } from '../toolkit/strings/strings';

export interface NewVersion {
  readonly waiting: Promise<void>;
  reload(): void;
}

export const renderNotification = (newVersion: NewVersion): HTMLElement => {
  const { newVersionIsReady, reload, dismiss } = strings.notification;
  const element = rootOf(html`<p class="new-version"></p>`, HTMLParagraphElement);
  void newVersion.waiting.then(() => {
    render(
      html`${newVersionIsReady}
        <button type="button" @click=${() => newVersion.reload()}>${reload}</button>
        <button type="button" @click=${() => render(nothing, element)}>${dismiss}</button>`,
      element,
    );
  });
  return element;
};
