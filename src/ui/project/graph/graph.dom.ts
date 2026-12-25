import type { OpenProject, PieceView } from '../../../application/project';
import { renderCard, type Card, type CardState } from './card/card.dom';
import {
  along,
  drawnAs,
  moveFrom,
  nameOfRow,
  pathTo,
  rowStop,
  rowsAround,
  shownAncestor,
  treeOf,
  type Entry,
  type Row,
} from './graph';
import {
  centresOf,
  slideFor,
  widthOf as layoutWidthOf,
  type Box,
  type Pane,
  type Sizes,
} from './layout';

export interface GraphHooks {
  moved(path: readonly PieceView[]): void;
  elaborate: OpenProject['elaborate'];
  branch(pieceId: string): Promise<{ root: PieceView; added: string }>;
  toggleBeside(pieceId: string): void;
}

export interface Graph {
  readonly element: HTMLElement;
  draw(): Promise<void>;
  enter(): void;
  keys(event: KeyboardEvent): void;
  goTo(pieceId: string): void;
  show(pieceId: string, facetId: string, text: string): void;
  showOpen(pieceId: string): void;
  closedBeside(pieceId: string): void;
  stop(): void;
}

type Arrow = 'up' | 'down' | 'left' | 'right';

const arrowKeys: Readonly<Record<string, Arrow>> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

interface State {
  readonly hooks: GraphHooks;
  readonly element: HTMLElement;
  readonly signal: AbortSignal;
  root: PieceView;
  current: string;
  readonly lastVisited: Map<string, string>;
  readonly cards: Map<string, Card>;
  readonly rowElements: Map<string, HTMLElement>;
  rows: readonly Row[];
  showable: ReadonlySet<string>;
  places: ReadonlyMap<string, Box>;
  entries: readonly Entry[];
  byId: Map<string, Entry>;
  watcher: ResizeObserver | undefined;
  watching: Card | undefined;
  replacing: boolean;
  readonly focus: Map<string, CardState['focus']>;
  readonly shown: Map<string, { facetId: string; text: string }>;
  open: string | undefined;
}

const remember = (st: State): void => {
  st.entries = treeOf(st.root);
  st.byId = new Map(st.entries.map((entry) => [entry.piece.id, entry]));
};

const entryOf = (st: State, id: string): Entry | undefined => st.byId.get(id);

const sizes: Sizes = { current: 560, gap: 32 };

const paneOf = (st: State): Pane => {
  const top = st.element.getBoundingClientRect().top;
  return {
    width: st.element.clientWidth,
    middle: window.innerHeight / 2 - top,
  };
};

const moveTo = (st: State, id: string): void => {
  if (id !== st.current) {
    const parent = entryOf(st, id)?.parentId;
    if (parent !== undefined) st.lastVisited.set(parent, id);
    st.current = id;
    place(st);
    moved(st);
  }
};

const goTo = (st: State, id: string, into?: HTMLElement): void => {
  moveTo(st, id);
  if (into !== undefined) into.focus({ preventScroll: true });
  else st.cards.get(id)?.focus();
};
const cardFor = (st: State, piece: PieceView): Card =>
  renderCard(piece, {
    level: entryOf(st, piece.id)!.level,
    current: () => st.current === piece.id,
    elaborate: st.hooks.elaborate,
    goTo: (into) => goTo(st, piece.id, into),
    addChild: () => void addUnder(st, piece.id),
    openBeside: () => st.hooks.toggleBeside(piece.id),
  });

const moved = (st: State): void => {
  st.hooks.moved(pathTo(st.entries, st.current).map(({ piece }) => piece));
};

const skipToEnd = (st: State): void => {
  for (const animation of st.element.getAnimations({ subtree: true })) animation.finish();
};

const watch = (st: State): void => {
  const current = st.cards.get(st.current)!;
  if (st.watcher !== undefined && st.watching === current) return;
  st.watcher?.disconnect();
  st.watcher = new ResizeObserver(() => {
    if (st.replacing) return;
    st.replacing = true;
    const placeWhenStill = (): void => {
      if (st.signal.aborted) return;
      const running = st.element
        .getAnimations({ subtree: true })
        .filter((animation) => animation.playState === 'running');
      if (running.length === 0) {
        st.replacing = false;
        place(st);
        skipToEnd(st);
        return;
      }
      void Promise.allSettled(running.map((animation) => animation.finished)).then(placeWhenStill);
    };
    placeWhenStill();
  });
  st.watcher.observe(st.element);
  current.observe(st.watcher);
  st.watching = current;
};

const rowElement = (st: State, row: Row): HTMLElement => {
  const name = nameOfRow(row);
  let element = st.rowElements.get(name);
  if (element === undefined) {
    element = document.createElement('div');
    element.setAttribute('role', 'toolbar');
    st.rowElements.set(name, element);
  }
  element.setAttribute('aria-label', name);
  return element;
};

const keepOrder = (container: HTMLElement, wanted: readonly HTMLElement[]): void => {
  let at = container.firstElementChild;
  for (const element of wanted) {
    if (element === at) {
      at = element.nextElementSibling;
      continue;
    }
    if (element.isConnected && container.isConnected) container.moveBefore(element, at);
    else container.insertBefore(element, at);
  }
};

const rowOf = (st: State, id: string | undefined): Row | undefined =>
  id === undefined ? undefined : st.rows.find((row) => row.ids.includes(id));

const pieceHolding = (st: State, node: EventTarget | null): string | undefined => {
  if (!(node instanceof Node)) return undefined;
  for (const [id, card] of st.cards) if (card.contains(node)) return id;
  return undefined;
};

const cursorPiece = (st: State): string | undefined => {
  const id = pieceHolding(st, document.activeElement);
  return id === st.current ? undefined : id;
};

const slide = (st: State): void => {
  const id = cursorPiece(st);
  const row = rowOf(st, id);
  const here = id === undefined ? undefined : st.places.get(id);
  const pane = { width: st.element.clientWidth, height: st.element.clientHeight };
  const offset = here === undefined ? 0 : (slideFor(here, pane) ?? 0);
  for (const [pieceId, box] of st.places) {
    const target = st.cards.get(pieceId);
    if (target === undefined) continue;
    const under = shownAncestor(st.entries, st.current, pieceId).piece.id;
    target.slideTo(box.x + (row?.ids.includes(under) === true ? offset : 0));
  }
};

const cursorInCard = (st: State): boolean => {
  const card = st.cards.get(st.current);
  const at = document.activeElement;
  return card !== undefined && at !== null && at !== card.element && card.contains(at);
};

const setFocus = (st: State): void => {
  const fields = cursorInCard(st) ? st.current : undefined;
  for (const id of st.cards.keys()) {
    st.focus.set(id, { element: false, fields: id === fields, name: false });
  }
  for (const row of st.rows) {
    const stop = row.ids.includes(st.current) ? st.current : rowStop(row, st.showable);
    for (const id of row.ids) {
      const isStop = id === stop;
      st.focus.set(id, {
        element: isStop && id === st.current,
        fields: id === fields,
        name: isStop && id !== st.current,
      });
    }
  }
};

const push = (st: State, id: string): void => {
  const card = st.cards.get(id);
  const entry = st.byId.get(id);
  if (card === undefined || entry === undefined) return;
  card.update({
    piece: entry.piece,
    look: drawnAs(st.entries, st.current, id),
    focus: st.focus.get(id) ?? { element: false, fields: false, name: false },
    open: st.open === id,
    shown: st.shown.get(id),
  });
};

const pushAll = (st: State): void => {
  for (const id of st.cards.keys()) push(st, id);
};

const arrangeRows = (st: State, places: ReadonlyMap<string, Box>): void => {
  const pane = { width: st.element.clientWidth, height: st.element.clientHeight };
  const showable = new Set<string>();
  const off: Card[] = [];
  for (const { piece } of st.entries) {
    const card = st.cards.get(piece.id);
    if (card === undefined) continue;
    if (drawnAs(st.entries, st.current, piece.id) === 'hidden') {
      off.push(card);
      continue;
    }
    const box = places.get(piece.id);
    if (box !== undefined && slideFor(box, pane) !== undefined) showable.add(piece.id);
  }
  st.showable = showable;
  st.places = places;
  st.rows = rowsAround(st.entries, st.current);

  keepOrder(st.element, [
    ...st.rows.map((row) => rowElement(st, row)),
    ...off.map((card) => card.element),
  ]);
  for (const row of st.rows) {
    keepOrder(
      rowElement(st, row),
      row.ids.flatMap((id) => st.cards.get(id)?.element ?? []),
    );
  }
  for (const [name, element] of st.rowElements) {
    if (st.rows.some((row) => nameOfRow(row) === name)) continue;
    element.remove();
    st.rowElements.delete(name);
  }
  setFocus(st);
  slide(st);
};

const place = (st: State): void => {
  const pieces = st.entries;
  const pane = paneOf(st);
  const widthOf = (id: string): number =>
    layoutWidthOf(st.entries, st.current, id, pane, sizes, {
      chip: (chip) => st.cards.get(chip)!.minWidth(),
      card: (card) => st.cards.get(card)!.ownWidth(),
    });

  const was = new Map([...st.cards].map(([id, card]) => [id, card.size()]));

  for (const { piece } of pieces) {
    const card = st.cards.get(piece.id);
    if (card === undefined) continue;
    card.beforeMeasuring(drawnAs(st.entries, st.current, piece.id) === 'hidden');
    push(st, piece.id);
  }

  for (const { piece } of pieces) {
    st.cards.get(piece.id)!.setWidth(widthOf(piece.id));
  }
  const tall = new Map(pieces.map(({ piece }) => [piece.id, st.cards.get(piece.id)!.size().h]));
  const heightOf = (id: string): number => tall.get(id)!;

  for (const { piece } of pieces) {
    const card = st.cards.get(piece.id)!;
    const from = was.get(piece.id)!;
    card.setWidth(from.w);
    card.setHeight(from.h);
  }
  st.element.offsetWidth;
  for (const { piece } of pieces) {
    const card = st.cards.get(piece.id)!;
    card.afterMeasuring();
    card.setWidth(widthOf(piece.id));
    card.setHeight(heightOf(piece.id));
  }

  const centres = centresOf(
    st.entries,
    st.current,
    (id) => ({ width: widthOf(id), height: heightOf(id) }),
    pane,
    sizes,
  );
  const places = new Map<string, Box>(
    [...centres].map(([id, at]) => [
      id,
      { x: at.x, y: at.y, width: widthOf(id), height: heightOf(id) },
    ]),
  );
  for (const { piece } of pieces) {
    const card = st.cards.get(piece.id)!;
    const at = places.get(piece.id);
    if (at !== undefined) card.placeAt(at.x, at.y);
    if (drawnAs(st.entries, st.current, piece.id) !== 'hidden') continue;
    const ancestor = shownAncestor(st.entries, st.current, piece.id).piece.id;
    if (ancestor === piece.id) continue;
    card.startAt(st.cards.get(ancestor)!);
  }

  arrangeRows(st, places);
  pushAll(st);
  watch(st);
};

const draw = (st: State): void => {
  remember(st);
  st.cards.clear();
  st.element.replaceChildren(
    ...st.entries.map(({ piece }) => {
      const card = cardFor(st, piece);
      st.cards.set(piece.id, card);
      return card.element;
    }),
  );
  place(st);
  skipToEnd(st);
  moved(st);
};

const addUnder = async (st: State, pieceId: string): Promise<void> => {
  const { root, added } = await st.hooks.branch(pieceId);
  st.root = root;
  remember(st);
  const entry = entryOf(st, added)!;
  const card = cardFor(st, entry.piece);
  const under = entry.parentId === undefined ? undefined : st.cards.get(entry.parentId);
  if (under !== undefined) card.startAt(under);
  st.cards.set(added, card);
  st.element.append(card.element);
  moveTo(st, added);
  card.enter();
};

const theFocusInAnotherRow = (
  st: State,
  target: EventTarget | null,
): { row: Row; focused: string } | undefined => {
  const focused = pieceHolding(st, target);
  const row = rowOf(st, focused);
  if (focused === undefined || row === undefined) return undefined;
  if (focused === st.current || row.ids.includes(st.current)) return undefined;
  return { row, focused };
};

const moveOnAnArrow = (st: State, target: EventTarget | null, where: Arrow): void => {
  const beside = theFocusInAnotherRow(st, target);
  if (beside !== undefined) {
    if (where === 'left' || where === 'right') {
      const to = along(beside.row, beside.focused, where);
      if (to !== undefined) goTo(st, to);
    }
    return;
  }
  const to = moveFrom(st.entries, st.current, where, st.lastVisited);
  if (to !== undefined) goTo(st, to);
};

const keysOn = (st: State): ((event: KeyboardEvent) => void) => {
  const onKeyDown = (event: KeyboardEvent): void => {
    const target = event.target;
    if (target instanceof HTMLTextAreaElement) return;
    const where = arrowKeys[event.key];
    if (where === undefined) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    moveOnAnArrow(st, target, where);
  };
  return onKeyDown;
};

const focusOn = (st: State): (() => void) => {
  const onFocusMove = (): void => {
    setFocus(st);
    pushAll(st);
    slide(st);
  };
  return onFocusMove;
};

export const renderGraph = (root: PieceView, hooks: GraphHooks): Graph => {
  const element = document.createElement('div');
  element.className = 'graph';
  const controller = new AbortController();
  const st: State = {
    hooks,
    element,
    signal: controller.signal,
    root,
    current: root.id,
    lastVisited: new Map(),
    cards: new Map(),
    rowElements: new Map(),
    rows: [],
    showable: new Set(),
    places: new Map(),
    entries: [],
    byId: new Map(),
    watcher: undefined,
    watching: undefined,
    replacing: false,
    focus: new Map(),
    shown: new Map(),
    open: undefined,
  };
  const keys = keysOn(st);
  element.addEventListener('keydown', keys, { signal: controller.signal });
  const onFocusMove = focusOn(st);
  element.addEventListener('focusin', onFocusMove, { signal: controller.signal });
  element.addEventListener('focusout', onFocusMove, { signal: controller.signal });
  return {
    element,
    draw: async () => {
      await document.fonts.ready;
      if (!st.signal.aborted) draw(st);
    },
    enter: () => st.cards.get(st.current)?.enter(),
    keys,
    goTo: (pieceId) => goTo(st, pieceId),
    show: (pieceId, facetId, text) => {
      st.shown.set(pieceId, { facetId, text });
      push(st, pieceId);
    },
    showOpen: (pieceId) => {
      st.open = pieceId;
      pushAll(st);
    },
    closedBeside: (pieceId) => {
      st.open = undefined;
      push(st, pieceId);
      const kind = drawnAs(st.entries, st.current, pieceId);
      if (st.cards.has(pieceId) && (kind === 'card' || kind === 'current')) {
        st.cards.get(pieceId)!.focusOpenBeside();
      } else st.cards.get(st.current)?.focus();
    },
    stop: () => {
      controller.abort();
      st.watcher?.disconnect();
    },
  };
};
