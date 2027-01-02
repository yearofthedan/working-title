import type { OpenProject, PieceView } from '../../../application/project/project';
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
  clampedShift,
  line,
  onTheLine,
  slideFor,
  widthOf as layoutWidthOf,
  type Box,
  type Pane,
  type Sizes,
} from './layout';
import { timingOf } from '../../toolkit/transition';
import './graph.css';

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
  showHelp(shown: boolean): void;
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
  readonly rowsElement: HTMLElement;
  readonly signal: AbortSignal;
  root: PieceView;
  current: string;
  readonly lastVisited: Map<string, string>;
  readonly cards: Map<string, Card>;
  readonly rowElements: Map<string, HTMLElement>;
  readonly labelElements: Map<number, HTMLElement>;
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
  helpShown: boolean;
  readonly shifts: Map<string, number>;
  hovered: string | undefined;
  mouseY: number | undefined;
  settling: ReturnType<typeof setTimeout> | undefined;
  grab: Grab | undefined;
}

interface Grab {
  readonly x: number;
  readonly y: number;
  readonly row: Row;
  readonly shift: number;
  readonly giveTheFocusBack: () => void;
  dragged: boolean;
}

const remember = (st: State): void => {
  st.entries = treeOf(st.root);
  st.byId = new Map(st.entries.map((entry) => [entry.piece.id, entry]));
};

const entryOf = (st: State, id: string): Entry | undefined => st.byId.get(id);

const sizes: Sizes = { current: 560, gap: 32, across: 12 };

const paneOf = (st: State): Pane => {
  const top = st.element.getBoundingClientRect().top;
  return {
    width: st.element.offsetWidth,
    middle: window.innerHeight / 2 - top,
  };
};

const startAtTheTop = (st: State): (() => void) => {
  const from = st.element.scrollTop;
  st.element.scrollTop = 0;
  return () => {
    const timing = timingOf(getComputedStyle(st.rowsElement));
    if (from === 0 || timing.duration === 0) return;
    st.rowsElement.animate([{ translate: `0 ${-from}px` }, { translate: '0 0' }], timing);
  };
};

const moveTo = (st: State, id: string): void => {
  if (id !== st.current) {
    const parent = entryOf(st, id)?.parentId;
    if (parent !== undefined) st.lastVisited.set(parent, id);
    st.current = id;
    const easeFromTheScroll = startAtTheTop(st);
    place(st);
    easeFromTheScroll();
    moved(st);
  }
};

const goTo = (st: State, id: string, typing = false): void => {
  const arriving = id !== st.current;
  moveTo(st, id);
  if (typing) st.cards.get(id)?.enter(arriving);
  else st.cards.get(id)?.focus();
};
const cardFor = (st: State, piece: PieceView): Card =>
  renderCard(piece, {
    level: entryOf(st, piece.id)!.level,
    current: () => st.current === piece.id,
    elaborate: st.hooks.elaborate,
    goTo: (typing) => goTo(st, piece.id, typing),
    addChild: () => void addUnder(st, piece.id),
    openBeside: () => st.hooks.toggleBeside(piece.id),
    resized: () => place(st),
  });

const moved = (st: State): void => {
  st.hooks.moved(pathTo(st.entries, st.current).map(({ piece }) => piece));
};

const skipToEnd = (st: State): void => {
  for (const animation of st.element.getAnimations({ subtree: true })) animation.finish();
};

const onceStill = (st: State, then: () => void): void => {
  if (st.signal.aborted) return;
  const running = st.element
    .getAnimations({ subtree: true })
    .filter((animation) => animation.playState === 'running');
  if (running.length === 0) then();
  else {
    void Promise.allSettled(running.map((animation) => animation.finished)).then(() =>
      onceStill(st, then),
    );
  }
};

const watch = (st: State): void => {
  const current = st.cards.get(st.current)!;
  if (st.watcher !== undefined && st.watching === current) return;
  st.watcher?.disconnect();
  st.watcher = new ResizeObserver(() => {
    if (st.replacing) return;
    st.replacing = true;
    onceStill(st, () => {
      st.replacing = false;
      place(st);
      skipToEnd(st);
    });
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

const labelElement = (st: State, level: number): HTMLElement => {
  let element = st.labelElements.get(level);
  if (element === undefined) {
    element = document.createElement('div');
    element.className = 'row-label';
    element.style.left = `${line}px`;
    element.setAttribute('aria-hidden', 'true');
    st.labelElements.set(level, element);
  }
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

const shiftOf = (st: State, row: Row): number => st.shifts.get(nameOfRow(row)) ?? 0;

const focusOffset = (st: State, row: Row): number => {
  const id = cursorPiece(st);
  const here = id === undefined || !row.ids.includes(id) ? undefined : st.places.get(id);
  if (here === undefined) return 0;
  return slideFor(here, st.element.clientWidth) ?? 0;
};

const offsetOf = (st: State, row: Row): number =>
  st.shifts.get(nameOfRow(row)) ?? (st.grab?.row === row ? st.grab.shift : focusOffset(st, row));

const slide = (st: State): void => {
  const offsets = new Map(st.rows.map((row) => [row, offsetOf(st, row)]));
  for (const [pieceId, box] of st.places) {
    const target = st.cards.get(pieceId);
    if (target === undefined) continue;
    const under = shownAncestor(st.entries, st.current, pieceId).piece.id;
    const own = rowOf(st, under);
    target.slideTo(box.x + (own === undefined ? 0 : offsets.get(own)!));
  }
  fade(st);
};

const leftsOf = (st: State, row: Row): readonly number[] =>
  row.ids.map((id) => {
    const box = st.places.get(id)!;
    return box.x - box.width / 2;
  });

const fade = (st: State): void => {
  for (const row of st.rows) {
    const from = onTheLine(leftsOf(st, row), shiftOf(st, row));
    row.ids.forEach((id, at) => {
      const away = id === st.current || row.ids.length === 1 ? 0 : Math.min(Math.abs(at - from), 3);
      st.cards.get(id)?.fade(away, st.hovered === nameOfRow(row));
    });
  }
};

const rowAt = (st: State, clientY: number): Row | undefined => {
  const y = clientY - st.rowsElement.getBoundingClientRect().top;
  return st.rows.find((row) =>
    row.ids.some((id) => {
      const box = st.places.get(id);
      return box !== undefined && Math.abs(box.y - y) <= box.height / 2;
    }),
  );
};

const scrolls = (row: Row | undefined): row is Row => row !== undefined && row.ids.length > 1;

const shiftTo = (st: State, row: Row, shift: number): void => {
  st.element.classList.add('scrolling');
  st.shifts.set(nameOfRow(row), clampedShift(leftsOf(st, row), shift));
  slide(st);
};

const stopScrolling = (st: State): void => {
  clearTimeout(st.settling);
  st.element.classList.remove('scrolling');
};

const settle = (st: State, row: Row): void => {
  stopScrolling(st);
  const lefts = leftsOf(st, row);
  st.shifts.set(nameOfRow(row), line - lefts[onTheLine(lefts, shiftOf(st, row))]!);
  slide(st);
};

const settleSoon = (st: State, row: Row): void => {
  clearTimeout(st.settling);
  st.settling = setTimeout(() => settle(st, row), 150);
};

const goBack = (st: State, but?: string): void => {
  if (st.hovered !== but) st.hovered = undefined;
  let dropped = false;
  for (const name of st.shifts.keys()) {
    if (name === but) continue;
    st.shifts.delete(name);
    dropped = true;
  }
  if (dropped) {
    stopScrolling(st);
    slide(st);
  } else fade(st);
};

const dragThreshold = 6;

const rowNameAt = (st: State, clientY: number): string | undefined => {
  const row = rowAt(st, clientY);
  return row === undefined ? undefined : nameOfRow(row);
};

const givingTheFocusBackFrom = (sentence: HTMLTextAreaElement): (() => void) => {
  const held = document.activeElement;
  const caret = sentence.selectionEnd;
  return () => {
    sentence.setSelectionRange(caret, caret);
    sentence.blur();
    if (held instanceof HTMLElement) held.focus({ preventScroll: true });
  };
};

const grabbed = (st: State, event: PointerEvent): Grab | undefined => {
  const row = rowAt(st, event.clientY);
  const target = event.target;
  if (!(target instanceof Node) || !scrolls(row) || event.button !== 0) return undefined;
  const mouse = event.pointerType === 'mouse';
  const id = pieceHolding(st, target);
  const card = id === undefined ? undefined : st.cards.get(id);
  if (card?.pressStays(target, mouse && id === st.current) === true) return undefined;
  const sentence = mouse && target instanceof HTMLTextAreaElement ? target : undefined;
  if (mouse && card !== undefined && sentence === undefined) event.preventDefault();
  stopScrolling(st);
  return {
    x: event.clientX,
    y: event.clientY,
    row,
    shift: offsetOf(st, row),
    giveTheFocusBack: sentence === undefined ? () => undefined : givingTheFocusBackFrom(sentence),
    dragged: false,
  };
};

const drag = (st: State, grab: Grab, event: PointerEvent): void => {
  const dx = event.clientX - grab.x;
  if (!grab.dragged) {
    const down = Math.abs(event.clientY - grab.y);
    if (Math.abs(dx) < dragThreshold || Math.abs(dx) < down) return;
    grab.dragged = true;
    grab.giveTheFocusBack();
    st.element.setPointerCapture(event.pointerId);
    st.hovered = nameOfRow(grab.row);
  }
  shiftTo(st, grab.row, grab.shift + dx);
};

const hover = (st: State, clientY: number): void => {
  const name = rowNameAt(st, clientY);
  if (name === st.hovered) return;
  goBack(st, name);
  st.hovered = name;
  fade(st);
};

const hoverAsItScrolls = (st: State): void => {
  const onScroll = (): void => {
    if (st.mouseY !== undefined && st.grab === undefined) hover(st, st.mouseY);
  };
  st.element.addEventListener('scroll', onScroll, { signal: st.signal });
};

const dragRows = (st: State): void => {
  const { element, signal } = st;
  const release = (): void => {
    const grab = st.grab;
    st.grab = undefined;
    if (grab?.dragged === true) settle(st, grab.row);
    else if (grab !== undefined && st.shifts.has(nameOfRow(grab.row))) settleSoon(st, grab.row);
  };
  const down = (event: PointerEvent): void => {
    goBack(st, rowNameAt(st, event.clientY));
    st.grab = grabbed(st, event);
  };
  const move = (event: PointerEvent): void => {
    if (event.pointerType === 'mouse') st.mouseY = event.clientY;
    if (event.buttons === 0) release();
    if (st.grab !== undefined) drag(st, st.grab, event);
    else if (event.pointerType === 'mouse') hover(st, event.clientY);
  };
  const leave = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse') return;
    st.mouseY = undefined;
    if (st.grab?.dragged === true) return;
    st.grab = undefined;
    goBack(st);
  };
  element.addEventListener('pointerdown', down, { signal, capture: true });
  element.addEventListener('pointermove', move, { signal });
  element.addEventListener('pointerup', release, { signal });
  element.addEventListener('pointercancel', release, { signal });
  element.addEventListener('pointerleave', leave, { signal });
};

const sidewaysBy = (event: WheelEvent): number => {
  if (event.shiftKey) return event.deltaY || event.deltaX;
  return Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : 0;
};

const wheelRows = (st: State): void => {
  const onWheel = (event: WheelEvent): void => {
    const dx = sidewaysBy(event);
    const row = rowAt(st, event.clientY);
    if (!scrolls(row) || dx === 0) return;
    event.preventDefault();
    st.hovered = nameOfRow(row);
    shiftTo(st, row, offsetOf(st, row) - dx);
    settleSoon(st, row);
  };
  st.element.addEventListener('wheel', onWheel, { signal: st.signal, passive: false });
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
    helpShown: st.helpShown,
    shown: st.shown.get(id),
  });
};

const pushAll = (st: State): void => {
  for (const id of st.cards.keys()) push(st, id);
};

const drawLabels = (st: State): void => {
  for (const [level, element] of st.labelElements) {
    if (st.rows.some((row) => row.level === level)) continue;
    element.remove();
    st.labelElements.delete(level);
  }
  for (const row of st.rows) {
    const label = labelElement(st, row.level);
    label.textContent = row.label;
    const box = st.places.get(row.ids[0]!)!;
    label.style.top = `${box.y - box.height / 2}px`;
  }
};

const arrangeRows = (st: State, places: ReadonlyMap<string, Box>): void => {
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
    if (box !== undefined && slideFor(box, st.element.clientWidth) !== undefined)
      showable.add(piece.id);
  }
  st.showable = showable;
  st.places = places;
  st.rows = rowsAround(st.entries, st.current);
  st.hovered = st.mouseY === undefined ? undefined : rowNameAt(st, st.mouseY);

  const rows = st.rows.map((row) => rowElement(st, row));
  const labels = st.rows.map((row) => labelElement(st, row.level));
  keepOrder(st.rowsElement, [...rows, ...labels, ...off.map((card) => card.element)]);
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
  drawLabels(st);
};

const shownFor = (st: State, id: string): string => {
  const ancestor = shownAncestor(st.entries, st.current, id).piece.id;
  return drawnAs(st.entries, st.current, ancestor) === 'hidden'
    ? entryOf(st, st.current)!.parentId!
    : ancestor;
};

const place = (st: State): void => {
  stopScrolling(st);
  st.shifts.clear();
  const pieces = st.entries;
  const pane = paneOf(st);
  const widthOf = (id: string): number =>
    layoutWidthOf(st.entries, st.current, id, pane, sizes, (card) =>
      st.cards.get(card)!.ownWidth(),
    );

  const scrolled = st.element.scrollTop;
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
  const heightOf = (id: string): number => Math.min(tall.get(id)!, tall.get(shownFor(st, id))!);

  for (const { piece } of pieces) {
    const card = st.cards.get(piece.id)!;
    const from = was.get(piece.id)!;
    card.setWidth(from.w);
    card.setHeight(from.h);
  }
  st.element.offsetWidth;
  st.element.scrollTop = scrolled;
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
    if (at !== undefined) card.placeAt(at.x, at.y - at.height / 2);
    else {
      const ancestor = shownAncestor(st.entries, st.current, piece.id).piece.id;
      if (ancestor !== piece.id) card.startAt(st.cards.get(ancestor)!);
    }
  }

  arrangeRows(st, places);
  pushAll(st);
  watch(st);
};

const draw = (st: State): void => {
  remember(st);
  st.cards.clear();
  st.labelElements.clear();
  st.rowsElement.replaceChildren(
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
  st.rowsElement.append(card.element);
  if (under !== undefined) card.startAt(under);
  st.cards.set(added, card);
  moveTo(st, added);
  card.enter(true);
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

const showWhatHasTheFocus = (st: State): void => {
  const at = document.activeElement;
  const id = pieceHolding(st, at);
  if (at === null || id === undefined || at instanceof HTMLTextAreaElement) return;
  const card = st.cards.get(id)!.element;
  if (id === st.current && at === card) return;
  (id === st.current ? at : card).scrollIntoView({ block: 'nearest', inline: 'nearest' });
};

const focusOn = (st: State): ((event: FocusEvent) => void) => {
  const onFocusMove = (event: FocusEvent): void => {
    if (event.type === 'focusin' && event.target instanceof Element) {
      if (event.target.matches(':focus-visible')) {
        stopScrolling(st);
        st.shifts.clear();
        onceStill(st, () => showWhatHasTheFocus(st));
      }
    }
    setFocus(st);
    pushAll(st);
    slide(st);
  };
  return onFocusMove;
};

export const renderGraph = (root: PieceView, hooks: GraphHooks): Graph => {
  const element = document.createElement('div');
  element.className = 'graph';
  const rowsElement = document.createElement('div');
  rowsElement.className = 'rows';
  element.append(rowsElement);
  const controller = new AbortController();
  const st: State = {
    hooks,
    element,
    rowsElement,
    signal: controller.signal,
    root,
    current: root.id,
    lastVisited: new Map(),
    cards: new Map(),
    rowElements: new Map(),
    labelElements: new Map(),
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
    helpShown: true,
    shifts: new Map(),
    hovered: undefined,
    mouseY: undefined,
    settling: undefined,
    grab: undefined,
  };
  dragRows(st);
  hoverAsItScrolls(st);
  wheelRows(st);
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
    enter: () => st.cards.get(st.current)?.enter(false),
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
    showHelp: (shown) => {
      st.helpShown = shown;
      const current = st.cards.get(st.current);
      if (current === undefined) return;
      const easeTheHelp = current.easingHelp();
      place(st);
      easeTheHelp();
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
      clearTimeout(st.settling);
      st.watcher?.disconnect();
    },
  };
};
