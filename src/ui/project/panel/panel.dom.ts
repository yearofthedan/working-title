import type {
  ChangedPiece,
  FacetView,
  OpenProject,
  PieceView,
} from '../../../application/project/project';
import type { Timer } from '../../../application/utils/timer';
import { html } from '../../toolkit/markup/lit';
import { rootOf } from '../../toolkit/markup/render-template.dom';
import { strings } from '../../toolkit/strings/strings';
import { renderFacetLabel, type FacetLabel } from '../shared/facet-label/facet-label.dom';
import { fieldsFor } from './panel';
import {
  renderChangedFile,
  type ChangedFile,
  type ChangedFileChoice,
} from './changed-file/changed-file.dom';
import './panel.css';

interface PanelHooks {
  readonly timer: Timer;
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
  stop(): void;
}

const theTitleOf = (piece: PieceView): HTMLElement =>
  rootOf(
    html`<div class="heading">
      <h2 id="panel-name">${piece.name}</h2>
      <button type="button">${strings.panel.close}</button>
    </div>`,
    HTMLDivElement,
  );

interface PanelField {
  readonly element: HTMLElement;
  readonly input: HTMLTextAreaElement;
  readonly facetLabel: FacetLabel;
}

const aFieldFor = (
  elaborate: OpenProject['elaborate'],
  pieceId: string,
  { id, text, label, guidance }: FacetView,
): PanelField => {
  const fieldId = `panel-${pieceId}-${id}`;
  const facetLabel = renderFacetLabel({ fieldId, label, guidance });
  const element = rootOf(
    html`<div class="facet">
      ${facetLabel.element}
      <textarea id=${fieldId}></textarea>
    </div>`,
    HTMLDivElement,
  );
  const input = element.querySelector('textarea')!;
  input.value = text;
  input.addEventListener('input', () => void elaborate(pieceId, id, input.value));
  return { element, input, facetLabel };
};

const focusTheFieldIn = (fields: ReadonlyMap<string, PanelField>): void => {
  const inputs = [...fields.values()].map(({ input }) => input);
  const opens = inputs.find((input) => input.value === '') ?? inputs.at(-1);
  opens?.focus();
};

const closeThePanelOnEsc = (element: HTMLElement, close: () => void): void => {
  element.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Escape') close();
  });
};

const longestDoubleClick = 500;

interface PanelHelp {
  drawAtOnce(): void;
  showHelp(shown: boolean): void;
  stop(): void;
}

const helpWhereTheFocusIs = (
  element: HTMLElement,
  timer: Timer,
  fields: () => Iterable<PanelField>,
): PanelHelp => {
  let helpShown = true;
  let keyUsedLast = false;
  let stopWaiting: (() => void) | undefined;
  const stop = (): void => {
    stopWaiting?.();
    stopWaiting = undefined;
  };
  const draw = (): void => {
    stop();
    for (const { input, facetLabel } of fields()) {
      const ease = facetLabel.easing();
      facetLabel.describe(input, helpShown);
      facetLabel.show(helpShown && input === document.activeElement);
      ease();
    }
  };
  const drawAtOnce = (): void => {
    draw();
    for (const { facetLabel } of fields()) facetLabel.settle();
  };
  const isPressed = (): boolean => element.matches(':active');
  const drawOnceNoClickCanFollow = (): void => {
    stop();
    stopWaiting = timer.after(longestDoubleClick, draw);
  };
  const onFocusMove = (): void => {
    if (isPressed()) return;
    if (stopWaiting === undefined || keyUsedLast) draw();
  };
  element.addEventListener('keydown', () => {
    keyUsedLast = true;
  });
  element.addEventListener('pointerdown', () => {
    keyUsedLast = false;
    stop();
  });
  element.addEventListener('focusin', onFocusMove);
  element.addEventListener('focusout', onFocusMove);
  element.addEventListener('pointerup', drawOnceNoClickCanFollow);
  element.addEventListener('pointercancel', draw);
  element.addEventListener('contextmenu', draw);
  element.addEventListener('dragend', draw);
  element.addEventListener('pointerleave', (event) => {
    if (isPressed()) element.setPointerCapture(event.pointerId);
  });
  return {
    drawAtOnce,
    showHelp: (shown) => {
      helpShown = shown;
      draw();
    },
    stop,
  };
};

const childrenWith = (block: ChangedFile | undefined): readonly HTMLElement[] =>
  block === undefined ? [] : [block.element];

export const renderPanel = (hooks: PanelHooks): Panel => {
  const element = rootOf(html`<aside></aside>`, HTMLElement);
  let openOn: string | undefined;
  let heading: HTMLElement | undefined;
  let fields = new Map<string, PanelField>();
  let block: ChangedFile | undefined;
  let blockOn: string | undefined;

  closeThePanelOnEsc(element, () => hooks.close());
  const help = helpWhereTheFocusIs(element, hooks.timer, () => fields.values());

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
      if (blockOn !== piece.id) {
        block?.element.remove();
        block = undefined;
        blockOn = undefined;
      }
      const title = theTitleOf(piece);
      title.querySelector('button')!.addEventListener('click', () => hooks.close());
      element.setAttribute('aria-labelledby', title.querySelector('h2')!.id);
      fields = new Map(
        fieldsFor(piece).map((facet) => [facet.id, aFieldFor(hooks.elaborate, piece.id, facet)]),
      );
      const wrappers = [...fields.values()].map((field) => field.element);
      wrappers.at(-1)?.classList.add('fills');
      element.replaceChildren(title, ...childrenWith(block), ...wrappers);
      element.classList.add('open');
      heading = title;
      focusTheFieldIn(fields);
      help.drawAtOnce();
    },

    close: () => {
      openOn = undefined;
      element.classList.remove('open');
    },

    show: (facetId, text) => {
      const field = fields.get(facetId);
      if (field !== undefined) field.input.value = text;
    },

    showHelp: (shown) => help.showHelp(shown),

    isOpenOn: (pieceId) => openOn === pieceId,

    stop: () => help.stop(),

    showChange: (pieceId, change) => {
      if (openOn !== pieceId || change === undefined) return;
      const made = blockFor(pieceId);
      if (made.alreadyShows(change)) return;
      heading?.after(made.element);
      made.show(change);
    },
  };
};
