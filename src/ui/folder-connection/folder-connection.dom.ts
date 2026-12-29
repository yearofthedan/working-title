import { html, render } from '../markup/lit';
import { rootOf } from '../markup/render-template.dom';
import { strings } from '../strings/strings';

export type Reconnecting = 'connected' | 'refused' | 'unanswered' | 'missing' | 'not-found';

export interface FolderConnection {
  readonly title: string;
  readonly refused: boolean;
  readonly projectsFolder: string;
  readonly folder: string;
  readonly notFound?: boolean;
  reconnect(): Promise<Reconnecting>;
}

const shownTitle = (title: string): string =>
  title === '' ? strings.project.untitledTitle : title;

const theLine = (): HTMLDivElement =>
  rootOf(
    html`<div role="status" aria-label=${strings.folderConnection.name}></div>`,
    HTMLDivElement,
  );

const notFoundIn = ({ title, projectsFolder, folder }: FolderConnection) =>
  html`<p>${strings.folderConnection.notFound(shownTitle(title), projectsFolder, folder)}</p>`;

export const renderFolderConnection = (connection: FolderConnection): HTMLElement => {
  const { notConnected, reconnect, browserWillAsk, refused } = strings.folderConnection;
  const title = shownTitle(connection.title);
  const element = theLine();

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
        if (answer === 'connected' || answer === 'missing') element.remove();
        else if (answer === 'not-found') render(notFoundIn(connection), element);
        else if (answer === 'refused') showRefused();
        else showNotConnected();
      },
      { once: true },
    );
  };

  if (connection.notFound === true) render(notFoundIn(connection), element);
  else if (connection.refused) showRefused();
  else showNotConnected();
  return element;
};
