import type {
  ChangedPiece,
  FacetView,
  OpenProject,
  PieceView,
} from '../../../application/project/project';
import { helpIcon } from '../../icons/help.dom';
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
  showHelp(shown: boolean): void;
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

const nameLine = (fieldId: string, { label, guidance }: FacetView) => {
  const name = html`<label for=${fieldId}>${label}</label>`;
  if (guidance === undefined) return name;
  return html`<div class="name-line">
    ${name}
    <p class="help" id="${fieldId}-help">${helpIcon()}${guidance}</p>
  </div>`;
};

const aFieldIn = (
  elaborate: OpenProject['elaborate'],
  fields: Map<string, HTMLTextAreaElement>,
  pieceId: string,
  facet: FacetView,
): HTMLElement => {
  const { id, text } = facet;
  const fieldId = `panel-${pieceId}-${id}`;
  const wrapper = rootOf(
    html`<div class="facet">
      ${nameLine(fieldId, facet)}
      <textarea id=${fieldId}></textarea>
    </div>`,
    HTMLDivElement,
  );
  const input = wrapper.querySelector('textarea')!;
  input.value = text;
  input.addEventListener('input', () => void elaborate(pieceId, id, input.value));
  fields.set(id, input);
  return wrapper;
};

const showTheHelpIn = (element: HTMLElement, shown: boolean): void => {
  for (const facet of element.querySelectorAll('.facet')) {
    const help = facet.querySelector<HTMLElement>('.help');
    if (help === null) continue;
    help.hidden = !shown;
    const input = facet.querySelector('textarea')!;
    if (shown) input.setAttribute('aria-describedby', help.id);
    else input.removeAttribute('aria-describedby');
  }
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
  element.addEventListener('dragend', show);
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
  let helpShown = true;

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
      showTheHelpIn(element, helpShown);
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

    showHelp: (shown) => {
      helpShown = shown;
      showTheHelpIn(element, shown);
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
