import type { ChangedPiece } from '../../application/project/project';
import { html, nothing, render } from '../toolkit/markup/lit';
import { rootOf } from '../toolkit/markup/render-template.dom';
import { strings } from '../toolkit/strings/strings';

export interface ChangedFiles {
  readonly element: HTMLElement;
  readonly show: (changes: readonly ChangedPiece[], onCompare: (pieceId: string) => void) => void;
}

export const renderChangedFiles = (): ChangedFiles => {
  const { heading, several, compare } = strings.changedFile;
  const element = rootOf(html`<p class="changed-files"></p>`, HTMLParagraphElement);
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
