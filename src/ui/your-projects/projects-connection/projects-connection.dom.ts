import { html, render } from '../../markup/lit';
import { rootOf } from '../../markup/render-template.dom';
import { strings } from '../../strings/strings';

export type Reconnecting = 'connected' | 'refused' | 'unanswered' | 'missing';

export interface ProjectsConnectionHooks {
  readonly folder: string;
  readonly reconnect: (() => Promise<Reconnecting>) | undefined;
}

export interface ProjectsConnection {
  readonly element: HTMLElement;
}

export const renderProjectsConnection = (hooks: ProjectsConnectionHooks): ProjectsConnection => {
  const { name, notConnected, reconnect, browserWillAsk, refused } = strings.projectsConnection;
  const element = rootOf(
    html`<div class="projects-connection" role="status" aria-label=${name}></div>`,
    HTMLDivElement,
  );

  const showRefused = (): void => {
    render(html`<p>${refused(hooks.folder)}</p>`, element);
  };

  const showNotConnected = (ask: () => Promise<Reconnecting>): void => {
    render(
      html`<p>${notConnected(hooks.folder)} <button type="button">${reconnect}</button></p>
        <p><small>${browserWillAsk}</small></p>`,
      element,
    );
    let asking = false;
    element.querySelector('button')!.addEventListener('click', async () => {
      if (asking) return;
      asking = true;
      try {
        if ((await ask()) === 'refused') showRefused();
      } finally {
        asking = false;
      }
    });
  };

  if (hooks.reconnect === undefined) showRefused();
  else showNotConnected(hooks.reconnect);
  return { element };
};
