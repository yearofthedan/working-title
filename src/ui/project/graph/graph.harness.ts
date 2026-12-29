import * as browser from 'vite-plus/test/browser';
import { type OpenProject } from '../../../application/project';
import { type Driver, type Opening } from '../../../test-helpers/drivers/driver';
import { anInMemoryProject } from './test-helpers/seed';
import { type SeededProject } from '../../../test-helpers/seed/seed';
import { root } from '../../test-helpers/staging';
import { vitestBrowserDriver } from '../../test-helpers/vitest-browser.driver';
import { graphSteps, seesOn, writerOn, type Sees, type Writer } from './graph.dsl';
import { renderGraph } from './graph.dom';
import { blurTheFocus } from './graph.page-object';

let stops: (() => void)[] = [];
let drawn: { readonly main: HTMLElement; readonly project: () => OpenProject } | undefined;

const stopTheGraphs = (): void => {
  for (const stop of stops.splice(0)) stop();
};

const drawOn = async (main: HTMLElement, project: OpenProject): Promise<void> => {
  let held = project;
  const graph = renderGraph(held.root, {
    moved: () => undefined,
    elaborate: (pieceId, facetId, text) => held.elaborate(pieceId, facetId, text),
    branch: async (pieceId) => {
      const { project: next, added } = await held.branch(pieceId);
      held = next;
      return { root: next.root, added };
    },
    toggleBeside: () => undefined,
  });
  main.replaceChildren(graph.element);
  await graph.draw();
  stops.push(() => graph.stop());
  drawn = { main, project: () => held };
};

const mountTheGraph = async (
  stage: {
    readonly width?: number;
    readonly project?: SeededProject;
  } = {},
): Promise<void> => {
  const { width = 1440, project } = stage;
  await browser.page.viewport(width, 900);
  stopTheGraphs();

  const main = root('main');
  main.style.width = `${width}px`;

  const { project: opened } = await anInMemoryProject(project);
  await drawOn(main, opened);
};

const reopenTheGraph = async (): Promise<void> => {
  const at = drawn;
  if (at === undefined) throw new Error('the graph is drawn on no main to draw it again on');
  stopTheGraphs();
  await drawOn(at.main, at.project());
};

const graphDriver = (name?: string): Driver => ({
  ...vitestBrowserDriver(name),
  clickAway: async () => blurTheFocus(),
});

export const graphWith = (
  project: SeededProject,
  width = 1440,
): { stage: Opening; writer: Writer; sees: Sees } => {
  const driver = graphDriver();
  const stage: Opening = {
    fresh: async () => {
      await mountTheGraph({ width, project });
    },
    reopen: () => reopenTheGraph(),
  };
  return {
    stage,
    writer: writerOn(driver, stage),
    sees: seesOn(driver),
  };
};

const sceneName = (name: string) =>
  browser.page
    .getByRole('group', { name, exact: true })
    .getByRole('heading', { name, exact: true });

export const pointer = {
  drags: (from: string, to: string): Promise<void> =>
    browser.userEvent.dragAndDrop(sceneName(from), sceneName(to)),
  swipes: (over: string, x: number): Promise<void> => sceneName(over).wheel({ delta: { x } }),
  rests: (on: string): Promise<void> => sceneName(on).hover(),
};

export const graphScenarioSteps = (driver: Driver) =>
  graphSteps(
    writerOn(
      driver,
      { fresh: () => mountTheGraph(), reopen: () => reopenTheGraph() },
      (project: SeededProject) => mountTheGraph({ project }),
    ),
    seesOn(driver),
  );
