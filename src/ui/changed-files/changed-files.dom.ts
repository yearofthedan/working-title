import type { ChangedPiece } from '../../application/project';
import { html, nothing, render } from '../markup/lit';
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
      render(
        first === undefined
          ? nothing
          : html`${changes.length === 1 ? heading(first.name) : several(changes.length)}
              <button type="button" @click=${() => onCompare(first.id)}>${compare}</button>`,
        element,
      );
    },
  };
};
