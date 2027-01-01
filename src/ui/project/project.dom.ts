import type { ChangedPiece, OpenProject, PieceView } from '../../application/project/project';
import type { Timer } from '../../application/utils/timer';
import { strings } from '../toolkit/strings/strings';
import { renderGraph, type Graph } from './graph/graph.dom';
import { renderHeading } from './heading/heading.dom';
import { renderPanel, type Panel } from './panel/panel.dom';

export interface ProjectHooks {
  readonly timer: Timer;
  readonly enterTheCurrentPiece?: boolean;
  readonly showHeading: (element: HTMLElement) => void;
  readonly showChanges: (
    changes: readonly ChangedPiece[],
    onCompare: (pieceId: string) => void,
  ) => void;
  readonly leave: () => void;
}

export interface ProjectScreen {
  readonly drawn: Promise<void>;
  readonly title: () => string;
  keys(event: KeyboardEvent): void;
  showHelp(shown: boolean): void;
  drop(): void;
  stop(): void;
  settled(): Promise<void>;
}

const whileWaiting = <T>(waiting: Set<Promise<void>>, one: Promise<T>): Promise<T> => {
  const held = one.then(
    () => undefined,
    () => undefined,
  );
  waiting.add(held);
  void held.then(() => waiting.delete(held));
  return one;
};

const settleTheScreen = async (
  writing: () => Promise<void>,
  waiting: Set<Promise<void>>,
): Promise<void> => {
  for (;;) {
    await writing();
    if (waiting.size === 0) return;
    await Promise.all(waiting);
  }
};

const choosingTheVersion = async (
  opened: () => OpenProject,
  panel: Panel,
  graph: Graph,
  pieceId: string,
  choice: 'mine' | 'file',
): Promise<string | undefined> => {
  const labels = strings.changedFile.labels;
  const label = choice === 'mine' ? labels.fromTheFolder : labels.fromWorkingTitle;
  const name =
    choice === 'mine'
      ? await opened().keepMine(pieceId, label)
      : await opened().useTheFiles(pieceId, label);
  if (name === undefined) return undefined;
  const piece = opened().read(pieceId);
  for (const facet of [...piece.facets, ...piece.longFacets]) {
    if (panel.isOpenOn(pieceId)) panel.show(facet.id, facet.text);
    graph.show(pieceId, facet.id, facet.text);
  }
  return name;
};

const showingTheChange = (
  changes: () => readonly ChangedPiece[],
  showChanges: ProjectHooks['showChanges'],
  panel: Panel,
  openOn: () => string | undefined,
  openBeside: (pieceId: string) => void,
): void => {
  showChanges(changes(), openBeside);
  const open = openOn();
  if (open !== undefined)
    panel.showChange(
      open,
      changes().find(({ id }) => id === open),
    );
};

export const renderProject = (
  main: HTMLElement,
  project: OpenProject,
  hooks: ProjectHooks,
): ProjectScreen => {
  const heading = renderHeading(() => hooks.leave());
  const title = project.title === '' ? strings.project.untitledTitle : project.title;
  heading.setTitle(title);
  hooks.showHeading(heading.element);

  let held = project;
  let open: string | undefined;
  const waiting = new Set<Promise<void>>();

  const relay = async (pieceId: string, facetId: string, text: string): Promise<void> => {
    const saved = held.elaborate(pieceId, facetId, text);
    // shortcut: the app passes a change from the card to the panel and back, until a third consumer needs to know about a change; then move it to an observable on OpenProject.
    if (panel.isOpenOn(pieceId)) panel.show(facetId, text);
    graph.show(pieceId, facetId, text);
    await saved;
  };

  const closeBeside = (): void => {
    const id = open;
    open = undefined;
    panel.close();
    if (id !== undefined) graph.closedBeside(id);
  };

  const showTheChange = (): void =>
    showingTheChange(
      () => held.changes(),
      hooks.showChanges,
      panel,
      () => open,
      openBeside,
    );

  const openBeside = (pieceId: string): void => {
    open = pieceId;
    graph.showOpen(pieceId);
    panel.open(held.read(pieceId));
    showTheChange();
  };

  const panel = renderPanel({
    timer: hooks.timer,
    elaborate: relay,
    close: closeBeside,
    choose: (pieceId, choice) =>
      whileWaiting(
        waiting,
        choosingTheVersion(() => held, panel, graph, pieceId, choice),
      ),
  });
  main.after(panel.element);

  const stopTheChanges = held.watchChanges(showTheChange);
  showTheChange();

  const pathNav = (path: readonly PieceView[]): void => {
    heading.showPath(path, (pieceId) => graph.goTo(pieceId));
  };

  const graph = renderGraph(held.root, {
    moved: pathNav,
    elaborate: relay,
    branch: async (pieceId) => {
      const { project: next, added } = await held.branch(pieceId);
      held = next;
      return { root: next.root, added };
    },
    toggleBeside: (pieceId) => {
      if (open === pieceId) {
        closeBeside();
        return;
      }
      openBeside(pieceId);
    },
  });

  main.replaceChildren(graph.element);
  const drawing = async (): Promise<void> => {
    await graph.draw();
    if (hooks.enterTheCurrentPiece === true) graph.enter();
  };

  const keys = (event: KeyboardEvent): void => {
    const target = event.target instanceof Node ? event.target : null;
    if (graph.element.contains(target)) return;
    graph.keys(event);
  };

  const stopTheScreen = (): void => {
    stopTheChanges();
    graph.stop();
    panel.stop();
    graph.element.remove();
    panel.element.remove();
  };

  return {
    drawn: drawing(),
    title: () => title,
    keys,
    showHelp: (shown) => {
      graph.showHelp(shown);
      panel.showHelp(shown);
    },
    settled: () => settleTheScreen(() => held.settled(), waiting),
    drop: () => {
      stopTheScreen();
      heading.clearPath();
    },
    stop: () => {
      stopTheScreen();
      heading.element.remove();
    },
  };
};
