import type { FacetView, OpenProject, PieceView } from '../../../../application/project/project';
import { helpIcon } from '../../../icons/help.dom';
import { openBesideIcon } from '../../../icons/open-beside.dom';
import { headingFor, html } from '../../../markup/lit';
import { rootOf } from '../../../markup/render-template.dom';
import { strings } from '../../../strings/strings';
import { whileMeasuring } from '../../../transition';
import { keyOnTheCard, type CardLook } from './card';
import './card.css';

interface CardHooks {
  readonly level: number;
  readonly current: () => boolean;
  readonly elaborate: OpenProject['elaborate'];
  readonly goTo: (into?: HTMLElement) => void;
  readonly addChild: () => void;
  readonly openBeside: () => void;
}

export interface Focus {
  readonly element: boolean;
  readonly fields: boolean;
  readonly name: boolean;
}

export interface CardState {
  readonly piece: PieceView;
  readonly look: CardLook;
  readonly focus: Focus;
  readonly open: boolean;
  readonly helpShown: boolean;
  readonly shown: { readonly facetId: string; readonly text: string } | undefined;
}

export interface Card {
  readonly element: HTMLElement;
  update(state: CardState): void;
  beforeMeasuring(hidden: boolean): void;
  afterMeasuring(): void;
  enter(): void;
  fade(away: number, lifted: boolean): void;
  pressStays(at: Node, typing: boolean): boolean;
  ownWidth(): number;
  observe(watcher: ResizeObserver): void;
  placeAt(x: number, y: number): void;
  slideTo(x: number): void;
  setWidth(px: number): void;
  setHeight(px: number | undefined): void;
  size(): { w: number; h: number };
  startAt(other: Card): void;
  focus(): void;
  focusOpenBeside(): void;
  contains(node: Node | null): boolean;
}

const fieldsOf = (card: HTMLElement): readonly HTMLElement[] => [
  ...card.querySelectorAll<HTMLElement>('textarea, .facet button, .open-beside'),
];

const nameButtonIn = (card: HTMLElement): HTMLElement | null =>
  card.querySelector<HTMLElement>('legend button');

const nameButton = (piece: PieceView): HTMLElement =>
  rootOf(html`<button type="button" tabindex="-1">${piece.name}</button>`, HTMLButtonElement);

const setHeading = (card: HTMLElement, piece: PieceView, current: boolean): void => {
  const heading = card.querySelector('h2, h3, h4')!;
  if (
    (heading.querySelector('button') === null) === current &&
    heading.textContent === piece.name
  ) {
    return;
  }
  heading.replaceChildren(
    ...(current ? [document.createTextNode(piece.name)] : [nameButton(piece)]),
  );
};

interface FacetField extends FacetView {
  readonly element: HTMLElement;
  readonly input: HTMLTextAreaElement;
  readonly shown: HTMLElement;
  readonly help: HTMLElement | undefined;
}

const nameLine = (fieldId: string, { label, guidance }: FacetView) => {
  const name = html`<label for=${fieldId}>${label}</label>`;
  if (guidance === undefined) return name;
  return html`<div class="name-line">
    ${name}
    <p class="help" id="${fieldId}-help">${helpIcon()}${guidance}</p>
  </div>`;
};

const field = (
  pieceId: string,
  facet: FacetView,
  elaborate: OpenProject['elaborate'],
): FacetField => {
  const { id, text } = facet;
  const fieldId = `facet-${pieceId}-${id}`;
  const element = rootOf(
    html`<div class="facet">
      ${nameLine(fieldId, facet)}
      <textarea id=${fieldId} tabindex="-1"></textarea>
      <div class="shown" aria-hidden="true">${text}</div>
    </div>`,
    HTMLDivElement,
  );
  const input = element.querySelector('textarea')!;
  const shown = element.querySelector<HTMLElement>('.shown')!;
  const help = element.querySelector<HTMLElement>('.help') ?? undefined;
  input.value = text;
  input.addEventListener('input', () => {
    shown.textContent = input.value;
    void elaborate(pieceId, id, input.value);
  });
  return { ...facet, element, input, shown, help };
};

const showHelp = ({ input, help }: FacetField, on: boolean): void => {
  if (help === undefined) return;
  help.hidden = !on;
  if (on) input.setAttribute('aria-describedby', help.id);
  else input.removeAttribute('aria-describedby');
};

const openBesideButton = (openBeside: () => void): HTMLElement => {
  const button = rootOf(
    html`<button
      type="button"
      class="open-beside"
      tabindex="-1"
      aria-label=${strings.card.openBeside}
      aria-pressed="false"
    ></button>`,
    HTMLButtonElement,
  );
  button.append(openBesideIcon());
  button.addEventListener('mousedown', (event) => event.preventDefault());
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    openBeside();
  });
  return button;
};

const keysHint = (piece: PieceView): HTMLElement => {
  const { write, nextRow, along, level } = strings.card.keyHints;
  return rootOf(
    html`<p class="keys" id="keys-${piece.id}">
      <kbd>${write.keys[0]}</kbd>${write.after}<kbd>${nextRow.keys[0]}</kbd>${nextRow.after}
      <kbd>${along.keys[0]}</kbd> <kbd>${along.keys[1]}</kbd>${along.after}
      <kbd>${level.keys[0]}</kbd> <kbd>${level.keys[1]}</kbd>${level.after}
    </p>`,
    HTMLParagraphElement,
  );
};

const keysOnTheCard = (card: Card, current: () => boolean): ((event: KeyboardEvent) => void) => {
  const onKeyDown = (event: KeyboardEvent): void => {
    const at = event.target;
    if (!(at instanceof HTMLElement) || !card.contains(at)) return;

    const stops = fieldsOf(card.element);
    const move = keyOnTheCard({
      current: current(),
      at: at === card.element ? 'card' : 'field',
      key: event.key,
      shift: event.shiftKey,
      where: stops.indexOf(at),
      stops: stops.length,
    });
    if (move === 'none') return;
    event.preventDefault();
    if (move === 'enter') card.enter();
    else if (move === 'back') card.focus();
    else (move === 'first' ? stops[0] : stops.at(-1))?.focus({ preventScroll: true });
  };
  return onKeyDown;
};

interface CardParts {
  readonly element: HTMLFieldSetElement;
  readonly facets: readonly FacetField[];
  readonly open: HTMLElement | undefined;
  readonly keys: HTMLElement;
}

const buildCard = (piece: PieceView, hooks: CardHooks): CardParts => {
  const element = rootOf(
    html`<fieldset tabindex="-1"><legend></legend></fieldset>`,
    HTMLFieldSetElement,
  );
  const heading = rootOf(headingFor(hooks.level, piece.name), HTMLElement);
  element.querySelector('legend')!.append(heading);
  const facets = piece.facets.map((facet) => field(piece.id, facet, hooks.elaborate));
  element.append(...facets.map(({ element: one }) => one));

  if (piece.childLabel !== undefined) {
    const button = rootOf(
      html`<button type="button" tabindex="-1">${strings.card.addA(piece.childLabel)}</button>`,
      HTMLButtonElement,
    );
    button.addEventListener('mousedown', (event) => event.preventDefault());
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      hooks.addChild();
    });
    (facets.at(-1)?.element ?? element).append(button);
  }

  const open = piece.longFacets.length === 0 ? undefined : openBesideButton(hooks.openBeside);
  if (open !== undefined) element.append(open);

  const keys = keysHint(piece);
  element.append(keys);

  element.addEventListener('click', (event) => {
    hooks.goTo(event.target instanceof HTMLTextAreaElement ? event.target : undefined);
  });

  return { element, facets, open, keys };
};

const markCurrent = (
  { element, facets, keys }: CardParts,
  current: boolean,
  helpShown: boolean,
): void => {
  if (current) element.setAttribute('aria-current', 'location');
  else element.removeAttribute('aria-current');
  if (current) element.setAttribute('aria-describedby', keys.id);
  else element.removeAttribute('aria-describedby');
  for (const facet of facets) showHelp(facet, current && helpShown);
};

const applyState = (parts: CardParts, state: CardState): void => {
  const { element, facets, open } = parts;
  const current = state.look === 'current';
  setHeading(element, state.piece, current);
  element.className = state.look;
  element.inert = state.look === 'hidden';
  markCurrent(parts, current, state.helpShown);
  element.tabIndex = state.focus.element ? 0 : -1;
  for (const one of fieldsOf(element)) one.tabIndex = state.focus.fields ? 0 : -1;
  const name = nameButtonIn(element);
  if (name !== null) name.tabIndex = state.focus.name ? 0 : -1;
  open?.setAttribute('aria-pressed', state.open ? 'true' : 'false');
  const shown = state.shown;
  if (shown === undefined) return;
  const made = facets.find((facet) => facet.id === shown.facetId);
  if (made !== undefined && made.input.value !== shown.text) {
    made.input.value = shown.text;
    made.shown.textContent = shown.text;
  }
};

export const renderCard = (piece: PieceView, hooks: CardHooks): Card => {
  const parts = buildCard(piece, hooks);
  const { element, open } = parts;

  const card: Card = {
    element,
    update: (state) => applyState(parts, state),
    beforeMeasuring: (hidden) => {
      element.style.transitionProperty = whileMeasuring(
        getComputedStyle(element).transitionProperty,
        hidden,
      );
      element.style.height = '';
    },
    enter: () => element.querySelector('textarea')?.focus({ preventScroll: true }),
    fade: (away, lifted) => {
      element.dataset['away'] = String(away);
      element.toggleAttribute('data-lifted', lifted);
    },
    pressStays: (at, typing) =>
      fieldsOf(element).some(
        (stop) => stop.contains(at) && (typing || !(stop instanceof HTMLTextAreaElement)),
      ),
    ownWidth: () =>
      parseFloat(getComputedStyle(element).getPropertyValue('--card-width-short-facet')),
    observe: (watcher) => {
      watcher.observe(element);
      for (const facet of element.querySelectorAll('.facet')) watcher.observe(facet);
    },
    placeAt: (x, y) => {
      element.style.left = `${x}px`;
      element.style.top = `${y}px`;
    },
    slideTo: (x) => {
      element.style.left = `${x}px`;
    },
    setWidth: (px) => {
      element.style.width = `${px}px`;
    },
    setHeight: (px) => {
      element.style.height = px === undefined ? '' : `${px}px`;
    },
    size: () => ({ w: element.offsetWidth, h: element.offsetHeight }),
    startAt: (other) => {
      element.style.left = other.element.style.left;
      element.style.top = other.element.style.top;
      element.style.width = other.element.style.width;
    },
    focus: () => element.focus({ preventScroll: true }),
    focusOpenBeside: () => open?.focus({ preventScroll: true }),
    contains: (node) => element.contains(node),
    afterMeasuring: () => {
      element.style.transitionProperty = '';
    },
  };
  element.addEventListener('keydown', keysOnTheCard(card, hooks.current));
  return card;
};
