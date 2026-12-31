import { html, render } from '../../toolkit/markup/lit';
import { rootOf } from '../../toolkit/markup/render-template.dom';
import { strings } from '../../toolkit/strings/strings';
import './projects-connection.css';

export type Reconnecting = 'connected' | 'refused' | 'unanswered' | 'unlisted' | 'missing';

export type ProjectsConnectionHooks =
  | {
      readonly kind: 'disconnected';
      readonly name: string;
      readonly reconnect: () => Promise<Reconnecting>;
    }
  | { readonly kind: 'refused'; readonly name: string }
  | { readonly kind: 'unlisted'; readonly name: string | undefined };

export interface ProjectsConnection {
  readonly element: HTMLElement;
}

export const renderProjectsConnection = (hooks: ProjectsConnectionHooks): ProjectsConnection => {
  const { name, notConnected, reconnect, browserWillAsk, refused, couldNotOpen, noFolder } =
    strings.projectsConnection;
  const element = rootOf(
    html`<div class="projects-connection" role="status" aria-label=${name}></div>`,
    HTMLDivElement,
  );

  const show = (line: string): void => {
    render(html`<p>${line}</p>`, element);
  };

  const showNotConnected = (folder: string, ask: () => Promise<Reconnecting>): void => {
    render(
      html`<p>${notConnected(folder)} <button type="button">${reconnect}</button></p>
        <p><small>${browserWillAsk}</small></p>`,
      element,
    );
    let asking = false;
    element.querySelector('button')!.addEventListener('click', async () => {
      if (asking) return;
      asking = true;
      try {
        if ((await ask()) === 'refused') show(refused(folder));
      } finally {
        asking = false;
      }
    });
  };

  if (hooks.kind === 'disconnected') showNotConnected(hooks.name, hooks.reconnect);
  else if (hooks.kind === 'refused') show(refused(hooks.name));
  else show(hooks.name === undefined ? noFolder : couldNotOpen(hooks.name));
  return { element };
};
