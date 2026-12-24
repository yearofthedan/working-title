import type { ChangedPiece, PieceView } from '../../../application/project';
import { html } from '../../markup/lit';
import { rootOf } from '../../markup/render-template.dom';
import { strings } from '../../strings/strings';

export interface Heading {
  readonly element: HTMLElement;
  setTitle(title: string): void;
  showPath(path: readonly PieceView[], onGoTo: (pieceId: string) => void): void;
  setChange(change: ChangedPiece | undefined, onCompare: (pieceId: string) => void): void;
}

export const renderHeading = (): Heading => {
  const element = rootOf(
    html`<header>
      <h1></h1>
      <p role="status"></p>
    </header>`,
    HTMLElement,
  );
  const name = element.querySelector('h1')!;
  const notice = element.querySelector('p')!;
  let showing: string | undefined;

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

    setChange: (change, onCompare) => {
      if (change === undefined) {
        showing = undefined;
        notice.replaceChildren();
        return;
      }
      if (change.id === showing) return;
      showing = change.id;
      const compare = document.createElement('button');
      compare.type = 'button';
      compare.textContent = strings.changedFile.compare;
      compare.addEventListener('click', () => onCompare(change.id));
      notice.replaceChildren(strings.changedFile.heading(change.name), ' ', compare);
    },
  };
};
