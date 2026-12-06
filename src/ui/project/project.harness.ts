import type { OpenProject } from '../../application/project';
import type { Driver, Opening } from '../../test-helpers/drivers/driver';
import { aProject, story, type SeededProject } from '../../test-helpers/seed/seed';
import { thePage } from '../../test-helpers/staging/staging';
import { renderHeader } from '../header/header.dom';
import { vitestBrowserDriver } from '../test-helpers/vitest-browser.driver';
import { renderProject } from './project.dom';
import { projectSeesOn, projectSteps, projectWriterOn } from './project.dsl';
import { seededWith } from './test-helpers/seed';
import { cardsIn, whereYouAreOnThePage } from './graph/test-helpers/reads';

let stopTheProject = (): void => undefined;

export const mountTheProject = async (
  open: () => Promise<OpenProject>,
  width = 1440,
): Promise<void> => {
  stopTheProject();
  await thePage(width);
  const main = document.querySelector<HTMLElement>('main')!;
  const header = renderHeader();
  main.before(header.element);
  const screen = await renderProject(header, main, await open());
  const keys = new AbortController();
  document.addEventListener('keydown', (event) => screen.keys(event), { signal: keys.signal });
  stopTheProject = () => {
    keys.abort();
    screen.stop();
    header.element.remove();
  };
};

export const projectWith = (
  project: SeededProject,
  width = 1440,
  store?: Parameters<typeof seededWith>[1],
) => {
  const driver = vitestBrowserDriver(undefined, 'page');
  const seeded = seededWith(project, store);
  const stage: Opening = {
    fresh: () => mountTheProject(seeded.open, width),
    reopen: () => mountTheProject(seeded.open, width),
  };
  return {
    stage,
    writer: projectWriterOn(driver, stage),
    sees: projectSeesOn(
      driver,
      cardsIn(() => document),
      whereYouAreOnThePage(),
    ),
    store: seeded.store,
  };
};

export const projectScenarioSteps = (driver: Driver) => {
  let seeded = seededWith(aProject(story()));
  const startingFrom = (project: SeededProject): Promise<void> => {
    seeded = seededWith(project);
    return mountTheProject(seeded.open);
  };
  const opening: Opening = {
    fresh: () => startingFrom(aProject(story())),
    reopen: () => mountTheProject(seeded.open),
  };
  const writer = projectWriterOn(driver, opening, startingFrom);
  return projectSteps(
    writer,
    projectSeesOn(
      driver,
      cardsIn(() => document),
      whereYouAreOnThePage(),
    ),
  );
};
