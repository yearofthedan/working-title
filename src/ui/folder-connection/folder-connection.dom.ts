import { html, nothing, render } from '../toolkit/markup/lit';
import { rootOf } from '../toolkit/markup/render-template.dom';
import { strings } from '../toolkit/strings/strings';

export type Reconnecting = 'connected' | 'refused' | 'unanswered' | 'missing' | 'not-found';

export interface FolderConnection {
  readonly title: string;
  readonly refused: boolean;
  reconnect(): Promise<Reconnecting>;
}

export const renderFolderConnection = (connection: FolderConnection): HTMLElement => {
  const { notConnected, reconnect, browserWillAsk, refused } = strings.folderConnection;
  const title = connection.title === '' ? strings.project.untitledTitle : connection.title;
  const element = rootOf(html`<div class="folder-connection"></div>`, HTMLDivElement);

  const showRefused = (): void => {
    render(html`<p>${refused(title)}</p>`, element);
  };

  const showNotConnected = (): void => {
    render(
      html`<p>${notConnected(title)} <button type="button">${reconnect}</button></p>
        <p><small>${browserWillAsk}</small></p>`,
      element,
    );
    const button = element.querySelector('button')!;
    button.disabled = false;
    button.addEventListener(
      'click',
      async () => {
        button.disabled = true;
        const answer = await connection.reconnect();
        if (answer === 'connected' || answer === 'missing' || answer === 'not-found')
          render(nothing, element);
        else if (answer === 'refused') showRefused();
        else showNotConnected();
      },
      { once: true },
    );
  };

  if (connection.refused) showRefused();
  else showNotConnected();
  return element;
};
