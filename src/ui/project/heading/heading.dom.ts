import type { ChangedPiece, PieceView } from '../../../application/project';
import { html } from '../../markup/lit';
import { rootOf } from '../../markup/render-template.dom';
import { strings } from '../../strings/strings';

export interface Heading {
  readonly element: HTMLElement;
  readonly changeNotice: HTMLElement;
  setTitle(title: string): void;
  showPath(path: readonly PieceView[], onGoTo: (pieceId: string) => void): void;
  setChanges(changes: readonly ChangedPiece[], onCompare: (pieceId: string) => void): void;
}

const showingTheChanges = (notice: HTMLElement): Heading['setChanges'] => {
  let showing = '';
  return (changes, onCompare) => {
    const [first] = changes;
    const next = first === undefined ? '' : `${first.id} ${changes.length}`;
    if (next === showing) return;
    showing = next;
    if (first === undefined) {
      notice.replaceChildren();
      return;
    }
    const { heading, several, compare } = strings.changedFile;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = compare;
    button.addEventListener('click', () => onCompare(first.id));
    notice.replaceChildren(
      changes.length === 1 ? heading(first.name) : several(changes.length),
      ' ',
      button,
    );
  };
};

export const renderHeading = (leave: () => void): Heading => {
  const element = rootOf(
    html`<header>
      <button type="button">${strings.project.yourProjects}</button>
      <span aria-hidden="true">${strings.project.holds}</span>
      <h1></h1>
    </header>`,
    HTMLElement,
  );
  const name = element.querySelector('h1')!;
  const changeNotice = rootOf(
    html`<p role="status" aria-label=${strings.changedFile.name}></p>`,
    HTMLParagraphElement,
  );
  element.querySelector('button')!.addEventListener('click', () => leave());

  return {
    element,
    changeNotice,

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

    setChanges: showingTheChanges(changeNotice),
  };
};
