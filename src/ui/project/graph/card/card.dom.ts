import type { FacetView, OpenProject, PieceView } from '../../../../application/project/project';
import { openBesideIcon } from '../../../toolkit/icons/open-beside.dom';
import { headingFor, html, render } from '../../../toolkit/markup/lit';
import { rootOf } from '../../../toolkit/markup/render-template.dom';
import { strings } from '../../../toolkit/strings/strings';
import { renderFacetLabel, type FacetLabel } from '../../shared/facet-label/facet-label.dom';
import { timingOf, whileMeasuring } from '../../../toolkit/transition';
import { facetToShow, keyOnTheCard, type CardLook } from './card';
import './card.css';

interface CardHooks {
  readonly level: number;
  readonly current: () => boolean;
  readonly elaborate: OpenProject['elaborate'];
  readonly goTo: (typing: boolean) => void;
  readonly addChild: () => void;
  readonly openBeside: () => void;
  readonly resized: () => void;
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
  easingHelp(): () => void;
  enter(arriving: boolean): void;
  fade(away: number, lifted: boolean): void;
  pressStays(at: Node, typing: boolean): boolean;
  ownWidth(): number;
  observe(watcher: ResizeObserver): void;
  placeAt(x: number, top: number): void;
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

const nameIn = ({ name, numbered }: PieceView): unknown => {
  if (numbered === undefined) return name;
  return html`<span class="number-prefix">${numbered.label} </span
    ><span class="number">${numbered.number}</span>`;
};

const nameButton = (piece: PieceView): HTMLElement =>
  rootOf(html`<button type="button" tabindex="-1">${nameIn(piece)}</button>`, HTMLButtonElement);

const setHeading = (card: HTMLElement, piece: PieceView, current: boolean): void => {
  const heading = card.querySelector('h2, h3, h4')!;
  if (
    (heading.querySelector('button') === null) === current &&
    heading.textContent === piece.name
  ) {
    return;
  }
  if (!current) {
    heading.replaceChildren(nameButton(piece));
    return;
  }
  const content = document.createDocumentFragment();
  render(nameIn(piece), content);
  heading.replaceChildren(content);
};

interface FacetField extends FacetView {
  readonly element: HTMLElement;
  readonly input: HTMLTextAreaElement;
  readonly shown: HTMLElement;
  readonly facetLabel: FacetLabel;
}

const field = (
  pieceId: string,
  facet: FacetView,
  elaborate: OpenProject['elaborate'],
): FacetField => {
  const { id, text, label, guidance } = facet;
  const fieldId = `facet-${pieceId}-${id}`;
  const facetLabel = renderFacetLabel({ fieldId, label, guidance });
  const element = rootOf(
    html`<div class="field">
      ${facetLabel.element}
      <textarea id=${fieldId} tabindex="-1"></textarea>
      <div class="shown" aria-hidden="true">${text}</div>
    </div>`,
    HTMLDivElement,
  );
  const input = element.querySelector('textarea')!;
  const shown = element.querySelector<HTMLElement>('.shown')!;
  input.value = text;
  input.addEventListener('input', () => {
    shown.textContent = input.value;
    void elaborate(pieceId, id, input.value);
  });
  return { ...facet, element, input, shown, facetLabel };
};

interface FacetsShown {
  readonly choices: HTMLElement | undefined;
  show(current: boolean): void;
  input(): HTMLTextAreaElement | undefined;
  settle(): void;
}

const roomForTheOutline = 'inset(0 -8px -6px)';

const oneAtATime = (facets: readonly FacetField[], resized: () => void): FacetsShown => {
  let chosen: number | undefined;
  let at = 0;
  let easing: Animation | undefined;

  const draw = (next: number): void => {
    at = next;
    facets.forEach(({ element }, one) => {
      element.hidden = one !== at;
    });
    choices?.querySelectorAll('button').forEach((button, one) => {
      button.setAttribute('aria-pressed', one === at ? 'true' : 'false');
    });
  };

  const settle = (): void => easing?.cancel();

  const easeFrom = (from: number): void => {
    const { element } = facets[at]!;
    const timing = timingOf(getComputedStyle(element));
    if (timing.duration === 0 || from === element.offsetHeight) return;
    easing = element.animate(
      [
        { height: `${from}px`, clipPath: roomForTheOutline },
        { height: `${element.offsetHeight}px`, clipPath: roomForTheOutline },
      ],
      timing,
    );
  };

  const choose = (event: Event, next: number): void => {
    event.stopPropagation();
    const from = facets[at]!.element.offsetHeight;
    chosen = next;
    settle();
    draw(next);
    resized();
    easeFrom(from);
    const { input } = facets[next]!;
    const into = input.value === '' ? input : event.currentTarget;
    if (into instanceof HTMLElement) into.focus({ preventScroll: true });
  };

  const choices =
    facets.length < 2
      ? undefined
      : rootOf(
          html`<div class="choices">
            ${facets.map(
              ({ label, shortName }, one) =>
                html`<button
                  type="button"
                  tabindex="-1"
                  @mousedown=${(event: Event) => event.preventDefault()}
                  @click=${(event: Event) => choose(event, one)}
                >
                  ${shortName ?? label}
                </button>`,
            )}
          </div>`,
          HTMLDivElement,
        );

  return {
    choices,
    show: (current) => {
      const next = facetToShow({ current, chosen, texts: facets.map(({ input }) => input.value) });
      chosen = current ? next : undefined;
      draw(next);
    },
    input: () => facets[at]?.input,
    settle,
  };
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
    if (move === 'enter') card.enter(false);
    else if (move === 'back') card.focus();
    else (move === 'first' ? stops[0] : stops.at(-1))?.focus();
  };
  return onKeyDown;
};

interface CardParts {
  readonly element: HTMLFieldSetElement;
  readonly facets: readonly FacetField[];
  readonly shown: FacetsShown;
  readonly open: HTMLElement | undefined;
  readonly keys: HTMLElement;
}

const buildCard = (piece: PieceView, hooks: CardHooks): CardParts => {
  const element = rootOf(
    html`<fieldset tabindex="-1"><legend></legend></fieldset>`,
    HTMLFieldSetElement,
  );
  const heading = rootOf(headingFor(hooks.level, nameIn(piece)), HTMLElement);
  element.querySelector('legend')!.append(heading);
  const facets = piece.facets.map((facet) => field(piece.id, facet, hooks.elaborate));
  const shown = oneAtATime(facets, hooks.resized);
  const body = rootOf(
    html`<div class="facet">${shown.choices}${facets.map(({ element: one }) => one)}</div>`,
    HTMLDivElement,
  );
  element.append(body);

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
    body.append(button);
  }

  const hasMoreThanItShows = piece.longFacets.length > 0 || piece.facets.length > 1;
  const open = hasMoreThanItShows ? openBesideButton(hooks.openBeside) : undefined;
  if (open !== undefined) element.append(open);

  const keys = keysHint(piece);
  element.append(keys);

  element.addEventListener('click', (event) => {
    hooks.goTo(event.target instanceof HTMLTextAreaElement);
  });

  return { element, facets, shown, open, keys };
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
  for (const { input, facetLabel } of facets) {
    facetLabel.describe(input, current && helpShown);
    facetLabel.show(current && helpShown);
  }
};

const applyState = (parts: CardParts, state: CardState): void => {
  const { element, facets, open } = parts;
  const current = state.look === 'current';
  setHeading(element, state.piece, current);
  element.className = state.look;
  element.inert = state.look === 'hidden';
  parts.shown.show(current);
  markCurrent(parts, current, state.helpShown);
  element.tabIndex = state.focus.element ? 0 : -1;
  for (const one of fieldsOf(element)) one.tabIndex = state.focus.fields ? 0 : -1;
  const name = nameButtonIn(element);
  if (name !== null) name.tabIndex = state.focus.name ? 0 : -1;
  open?.setAttribute('aria-pressed', state.open ? 'true' : 'false');
  const typed = state.shown;
  if (typed === undefined) return;
  const made = facets.find((facet) => facet.id === typed.facetId);
  if (made !== undefined && made.input.value !== typed.text) {
    made.input.value = typed.text;
    made.shown.textContent = typed.text;
  }
};

export const renderCard = (piece: PieceView, hooks: CardHooks): Card => {
  const parts = buildCard(piece, hooks);
  const { element, facets, open } = parts;

  const card: Card = {
    element,
    update: (state) => applyState(parts, state),
    beforeMeasuring: (hidden) => {
      for (const { facetLabel } of facets) facetLabel.settle();
      parts.shown.settle();
      element.style.transitionProperty = whileMeasuring(
        getComputedStyle(element).transitionProperty,
        hidden,
      );
      element.style.height = '';
    },
    enter: (arriving) => parts.shown.input()?.focus({ preventScroll: arriving }),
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
    placeAt: (x, top) => {
      element.style.left = `${x}px`;
      element.style.top = `${top}px`;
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
      element.style.width = other.element.style.width;
      const lower = (other.element.offsetHeight - element.offsetHeight) / 2;
      element.style.top = `${Number.parseFloat(other.element.style.top) + lower}px`;
    },
    focus: () => element.focus({ preventScroll: true }),
    focusOpenBeside: () => open?.focus(),
    contains: (node) => element.contains(node),
    afterMeasuring: () => {
      element.style.transitionProperty = '';
    },
    easingHelp: () => {
      const eases = facets.map(({ facetLabel }) => facetLabel.easing());
      return () => {
        for (const ease of eases) ease();
      };
    },
  };
  element.addEventListener('beforeinput', () => {
    if (element.getAnimations().length === 0) element.style.height = '';
  });
  element.addEventListener('keydown', keysOnTheCard(card, hooks.current));
  return card;
};
