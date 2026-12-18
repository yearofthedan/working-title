import type { FacetView, OpenProject, PieceView } from '../../../application/project';
import { html } from '../../markup/lit';
import { rootOf } from '../../markup/render-template.dom';
import { strings } from '../../strings/strings';
import { fieldsFor } from './panel';

interface PanelHooks {
  readonly elaborate: OpenProject['elaborate'];
  readonly close: () => void;
}

export interface Panel {
  readonly element: HTMLElement;
  open(piece: PieceView): void;
  close(): void;
  show(facetId: string, text: string): void;
  isOpenOn(pieceId: string): boolean;
}

export const renderPanel = (hooks: PanelHooks): Panel => {
  const element = rootOf(html`<aside></aside>`, HTMLElement);
  let openOn: string | undefined;
  let fields = new Map<string, HTMLTextAreaElement>();

  element.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Escape') hooks.close();
  });

  const field = (pieceId: string, { id, label, text }: FacetView): HTMLElement => {
    const fieldId = `panel-${pieceId}-${id}`;
    const wrapper = rootOf(
      html`<div class="facet">
        <label for=${fieldId}>${label}</label>
        <textarea id=${fieldId}></textarea>
      </div>`,
      HTMLDivElement,
    );
    const input = wrapper.querySelector('textarea')!;
    input.value = text;
    input.addEventListener('input', () => void hooks.elaborate(pieceId, id, input.value));
    fields.set(id, input);
    return wrapper;
  };

  return {
    element,

    open: (piece) => {
      openOn = piece.id;
      fields = new Map();
      const heading = rootOf(
        html`<div class="heading">
          <h2 id="panel-name">${piece.name}</h2>
          <button type="button">${strings.panel.close}</button>
        </div>`,
        HTMLDivElement,
      );
      const name = heading.querySelector('h2')!;
      const close = heading.querySelector('button')!;
      element.setAttribute('aria-labelledby', name.id);
      close.addEventListener('click', () => hooks.close());
      const shown = fieldsFor(piece);
      const wrappers = shown.map((facet) => field(piece.id, facet));
      wrappers.at(-1)?.classList.add('fills');
      element.replaceChildren(heading, ...wrappers);
      element.classList.add('open');
      const opens = shown.find(({ text }) => text === '') ?? shown.at(-1);
      if (opens !== undefined) fields.get(opens.id)?.focus();
    },

    close: () => {
      openOn = undefined;
      element.classList.remove('open');
    },

    show: (facetId, text) => {
      const input = fields.get(facetId);
      if (input !== undefined) input.value = text;
    },

    isOpenOn: (pieceId) => openOn === pieceId,
  };
};
