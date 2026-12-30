import type {
  ChangedPiece,
  FacetView,
  OpenProject,
  PieceView,
} from '../../../application/project/project';
import { html } from '../../markup/lit';
import { rootOf } from '../../markup/render-template.dom';
import { strings } from '../../strings/strings';
import { fieldsFor } from './panel';
import {
  renderChangedFile,
  type ChangedFile,
  type ChangedFileChoice,
} from './changed-file/changed-file.dom';
import './panel.css';

interface PanelHooks {
  readonly elaborate: OpenProject['elaborate'];
  readonly close: () => void;
  readonly choose: (pieceId: string, choice: ChangedFileChoice) => Promise<string | undefined>;
}

export interface Panel {
  readonly element: HTMLElement;
  open(piece: PieceView): void;
  close(): void;
  show(facetId: string, text: string): void;
  isOpenOn(pieceId: string): boolean;
  showChange(pieceId: string, change: ChangedPiece | undefined): void;
}

const theTitleOf = (piece: PieceView): HTMLElement =>
  rootOf(
    html`<div class="heading">
      <h2 id="panel-name">${piece.name}</h2>
      <button type="button">${strings.panel.close}</button>
    </div>`,
    HTMLDivElement,
  );

const aFieldIn = (
  elaborate: OpenProject['elaborate'],
  fields: Map<string, HTMLTextAreaElement>,
  pieceId: string,
  { id, label, text, guidance }: FacetView,
): HTMLElement => {
  const fieldId = `panel-${pieceId}-${id}`;
  const helpId = `${fieldId}-help`;
  const name = html`<label for=${fieldId}>${label}</label>`;
  const wrapper = rootOf(
    guidance === undefined
      ? html`<div class="facet">
          ${name}
          <textarea id=${fieldId}></textarea>
        </div>`
      : html`<div class="facet">
          <div class="name-line">
            ${name}
            <p class="help" id=${helpId}>${guidance}</p>
          </div>
          <textarea id=${fieldId} aria-describedby=${helpId}></textarea>
        </div>`,
    HTMLDivElement,
  );
  const input = wrapper.querySelector('textarea')!;
  input.value = text;
  input.addEventListener('input', () => void elaborate(pieceId, id, input.value));
  fields.set(id, input);
  return wrapper;
};

const focusTheFieldIn = (fields: ReadonlyMap<string, HTMLTextAreaElement>): void => {
  const inputs = [...fields.values()];
  const opens = inputs.find((input) => input.value === '') ?? inputs.at(-1);
  opens?.focus();
};

const closeThePanelOnEsc = (element: HTMLElement, close: () => void): void => {
  element.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Escape') close();
  });
};

const showHelpWhereTheFocusIs = (element: HTMLElement): void => {
  const show = (): void => {
    for (const facet of element.querySelectorAll('.facet')) {
      facet.classList.toggle('with-focus', facet.contains(document.activeElement));
    }
  };
  const isPressed = (): boolean => element.matches(':active');
  const showUnlessPressed = (): void => {
    if (!isPressed()) show();
  };
  element.addEventListener('focusin', showUnlessPressed);
  element.addEventListener('focusout', showUnlessPressed);
  element.addEventListener('pointerup', show);
  element.addEventListener('pointercancel', show);
  element.addEventListener('pointerleave', (event) => {
    if (isPressed()) element.setPointerCapture(event.pointerId);
  });
};

const childrenWith = (block: ChangedFile | undefined): readonly HTMLElement[] =>
  block === undefined ? [] : [block.element];

export const renderPanel = (hooks: PanelHooks): Panel => {
  const element = rootOf(html`<aside></aside>`, HTMLElement);
  let openOn: string | undefined;
  let heading: HTMLElement | undefined;
  let fields = new Map<string, HTMLTextAreaElement>();
  let block: ChangedFile | undefined;
  let blockOn: string | undefined;

  closeThePanelOnEsc(element, () => hooks.close());
  showHelpWhereTheFocusIs(element);

  const theBlock = (pieceId: string): ChangedFile => {
    const made = renderChangedFile({
      choose: (choice) => hooks.choose(pieceId, choice),
      afterChoosing: () => {
        if (block === made) focusTheFieldIn(fields);
      },
    });
    block = made;
    blockOn = pieceId;
    return made;
  };

  const blockFor = (pieceId: string): ChangedFile => {
    if (blockOn === pieceId && block !== undefined) return block;
    return theBlock(pieceId);
  };

  return {
    element,

    open: (piece) => {
      openOn = piece.id;
      fields = new Map();
      if (blockOn !== piece.id) {
        block?.element.remove();
        block = undefined;
        blockOn = undefined;
      }
      const title = theTitleOf(piece);
      title.querySelector('button')!.addEventListener('click', () => hooks.close());
      element.setAttribute('aria-labelledby', title.querySelector('h2')!.id);
      const wrappers = fieldsFor(piece).map((facet) =>
        aFieldIn(hooks.elaborate, fields, piece.id, facet),
      );
      wrappers.at(-1)?.classList.add('fills');
      element.replaceChildren(title, ...childrenWith(block), ...wrappers);
      element.classList.add('open');
      heading = title;
      focusTheFieldIn(fields);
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

    showChange: (pieceId, change) => {
      if (openOn !== pieceId || change === undefined) return;
      const made = blockFor(pieceId);
      if (made.alreadyShows(change)) return;
      heading?.after(made.element);
      made.show(change);
    },
  };
};
