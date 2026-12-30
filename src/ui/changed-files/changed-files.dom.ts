import type { ChangedPiece } from '../../application/project';
import { html } from '../markup/lit';
import { rootOf } from '../markup/render-template.dom';
import { strings } from '../strings/strings';

export interface ChangedFiles {
  readonly element: HTMLElement;
  readonly show: (changes: readonly ChangedPiece[], onCompare: (pieceId: string) => void) => void;
}

export const renderChangedFiles = (): ChangedFiles => {
  const { name, heading, several, compare } = strings.changedFile;
  const element = rootOf(html`<p role="status" aria-label=${name}></p>`, HTMLParagraphElement);
  let showing = '';

  return {
    element,
    show: (changes, onCompare) => {
      const [first] = changes;
      const next = first === undefined ? '' : `${first.id} ${changes.length}`;
      if (next === showing) return;
      showing = next;
      if (first === undefined) {
        element.replaceChildren();
        return;
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = compare;
      button.addEventListener('click', () => onCompare(first.id));
      element.replaceChildren(
        changes.length === 1 ? heading(first.name) : several(changes.length),
        ' ',
        button,
      );
    },
  };
};
