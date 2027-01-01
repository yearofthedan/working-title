import type { PieceView } from '../../../application/project/project';
import { html } from '../../toolkit/markup/lit';
import { rootOf } from '../../toolkit/markup/render-template.dom';
import { strings } from '../../toolkit/strings/strings';
import './heading.css';

export interface Heading {
  readonly element: HTMLElement;
  setTitle(title: string): void;
  showPath(path: readonly PieceView[], onGoTo: (pieceId: string) => void): void;
  clearPath(): void;
}

export const renderHeading = (leave: () => void): Heading => {
  const element = rootOf(
    html`<header class="project-heading">
      <button type="button">${strings.project.yourProjects}</button>
      <span aria-hidden="true">${strings.project.holds}</span>
      <h1></h1>
    </header>`,
    HTMLElement,
  );
  const name = element.querySelector('h1')!;
  element.querySelector('button')!.addEventListener('click', () => leave());

  return {
    element,

    setTitle: (title) => {
      name.textContent = title;
    },

    showPath: (path, onGoTo) => {
      let nav = element.querySelector('nav');
      if (nav === null) {
        nav = document.createElement('nav');
        nav.setAttribute('aria-label', strings.project.whereYouAre);
        element.append(nav);
      }

      const current = path.at(-1);
      const list = document.createElement('ol');
      for (const piece of path) {
        const item = document.createElement('li');
        if (piece.id === current?.id) {
          item.setAttribute('aria-current', 'location');
          item.textContent = piece.name;
        } else {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = piece.name;
          button.addEventListener('click', () => onGoTo(piece.id));
          item.append(button);
        }
        list.append(item);
      }
      nav.replaceChildren(list);
    },

    clearPath: () => {
      element.querySelector('nav')?.remove();
    },
  };
};
