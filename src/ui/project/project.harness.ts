import type { ProjectStore } from '../../ports/project-store';
import type { Driver, Opening } from '../../test-helpers/drivers/driver';
import { aProject, inMemory, story, type SeededProject } from '../../test-helpers/seed/seed';
import { thePage } from '../../test-helpers/staging/staging';
import { renderHeader } from '../header/header.dom';
import { vitestBrowserDriver } from '../test-helpers/vitest-browser.driver';
import { renderProject } from './project.dom';
import { projectSeesOn, projectSteps, projectWriterOn } from './project.dsl';
import { openedFrom } from './test-helpers/seed';
import { appReadsOnThePage } from './test-helpers/staging';

let stopTheProject = (): void => undefined;

export const mountTheProject = async (store: ProjectStore, width = 1440): Promise<void> => {
  stopTheProject();
  await thePage(width);
  const main = document.querySelector<HTMLElement>('main')!;
  const header = renderHeader();
  main.before(header.element);
  const screen = await renderProject(header, main, await openedFrom(store));
  const keys = new AbortController();
  document.addEventListener('keydown', (event) => screen.keys(event), { signal: keys.signal });
  stopTheProject = () => {
    keys.abort();
    screen.stop();
    header.element.remove();
  };
};

const mountingOn = (store: ProjectStore, width: number, project: SeededProject): Opening => ({
  fresh: async () => {
    if ((await store.load()) === undefined) await store.save(project);
    await mountTheProject(store, width);
  },
  reopen: () => mountTheProject(store, width),
});

export const projectWith = (project: SeededProject, width = 1440, store = inMemory()) => {
  const driver = vitestBrowserDriver(undefined, 'page');
  const stage = mountingOn(store, width, project);
  return {
    stage,
    writer: projectWriterOn(driver, stage),
    sees: projectSeesOn(driver, appReadsOnThePage()),
    store,
  };
};

export const projectScenarioSteps = (driver: Driver) => {
  let store = inMemory();
  const opening: Opening = {
    fresh: () => mountingOn((store = inMemory()), 1440, aProject(story())).fresh(),
    reopen: () => mountTheProject(store),
  };
  const writer = projectWriterOn(driver, opening, async (project) => {
    store = inMemory();
    await store.save(project);
    await mountTheProject(store);
  });
  return projectSteps(writer, projectSeesOn(driver, appReadsOnThePage()));
};
