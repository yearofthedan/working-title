import { html, render } from '../markup/lit';
import { rootOf } from '../markup/render-template.dom';
import { strings } from '../strings/strings';

export type Reconnecting = 'connected' | 'refused' | 'unanswered' | 'missing';

export interface FolderConnection {
  readonly title: string;
  readonly refused: boolean;
  reconnect(): Promise<Reconnecting>;
}

export const renderFolderConnection = (connection: FolderConnection): HTMLElement => {
  const { name, notConnected, reconnect, browserWillAsk, refused } = strings.folderConnection;
  const title = connection.title === '' ? strings.project.untitledTitle : connection.title;
  const element = rootOf(html`<div role="status" aria-label=${name}></div>`, HTMLDivElement);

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
        // shortcut: a folder that is gone once the browser allows it is not shown, as before this line existed; upgrade when the backlog's renamed, moved or deleted folder entry gives it a line of its own.
        if (answer === 'connected' || answer === 'missing') element.remove();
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
