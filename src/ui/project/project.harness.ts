import type { OpenProject } from '../../application/project/project';
import type { Driver, Opening } from '../../test-helpers/drivers/driver';
import { aFakeFolder, type FakeFolder } from '../../test-helpers/folders/fake-folder';
import { aFakeTimer, type FakeTimer } from '../../test-helpers/folders/fake-timer';
import { aProject, story, type SeededProject } from '../../test-helpers/seed/seed';
import { thePage } from '../../test-helpers/staging/staging';
import { vitestBrowserDriver } from '../test-helpers/vitest-browser.driver';
import { renderProject, type ProjectScreen } from './project.dom';
import {
  projectSeesOn,
  projectSteps,
  projectWriterOn,
  type ProjectSees,
  type ProjectWriter,
} from './project.dsl';
import { seededOverAFolder, seededWith, type Seeded } from './test-helpers/seed';

let stopTheProject = (): void => undefined;
let mounted: ProjectScreen | undefined;

interface Reported {
  readonly ids: readonly string[];
  readonly names: readonly string[];
  readonly compare: (pieceId: string) => void;
}

let reported: Reported = { ids: [], names: [], compare: () => undefined };

export const theChangesReported = (): readonly string[] => reported.names;

export const comparesTheFirstChange = (): void => reported.compare(reported.ids[0]!);

const mountTheProject = async (
  open: () => Promise<OpenProject>,
  timer: FakeTimer,
  width = 1440,
  afterOpening?: (opened: OpenProject) => Promise<void>,
): Promise<void> => {
  stopTheProject();
  await thePage(width);
  const main = document.querySelector<HTMLElement>('main')!;
  const opened = await open();
  await afterOpening?.(opened);
  const screen = renderProject(main, opened, {
    timer,
    showHeading: (element) => main.before(element),
    showChanges: (changes, compare) => {
      reported = {
        ids: changes.map(({ id }) => id),
        names: changes.map(({ name }) => name),
        compare,
      };
    },
    leave: () => undefined,
  });
  mounted = screen;
  await screen.drawn;
  const keys = new AbortController();
  document.addEventListener('keydown', (event) => screen.keys(event), { signal: keys.signal });
  stopTheProject = () => {
    keys.abort();
    screen.stop();
  };
};

const settleTheProject = async (timer: FakeTimer): Promise<void> => {
  for (;;) {
    await mounted?.settled();
    if (!timer.fire()) return;
  }
};

export const projectWith = (
  project: SeededProject,
  width = 1440,
  store?: Parameters<typeof seededWith>[1],
) => {
  const driver = vitestBrowserDriver(undefined, 'page');
  const timer = aFakeTimer();
  const seeded = seededWith(project, store);
  const stage: Opening = {
    fresh: () => mountTheProject(seeded.open, timer, width),
    reopen: () => mountTheProject(seeded.open, timer, width),
  };
  return {
    stage,
    writer: projectWriterOn(driver, stage),
    sees: projectSeesOn(driver),
    store: seeded.store,
    timer,
  };
};

export interface OverAFolder extends Seeded {
  readonly folder: FakeFolder;
  readonly timer: FakeTimer;
  readonly stage: Opening;
  readonly writer: ProjectWriter;
  readonly sees: ProjectSees;
  readonly settle: () => Promise<void>;
}

export const projectOverAFolder = (
  project: SeededProject,
  width = 1440,
  holdTheCopy?: (directory: string, stem: string, label: string) => Promise<void> | void,
): OverAFolder => {
  const timer = aFakeTimer();
  const folder = aFakeFolder(timer, undefined, undefined, holdTheCopy);
  const seeded = seededOverAFolder(project, folder.folder, timer);
  const stage: Opening = {
    fresh: () => mountTheProject(seeded.open, timer, width),
    // shortcut: reopen waits for the reads on opening before the screen subscribes, so it covers only a change the app already holds; upgrade when a case needs those reads to finish after the screen subscribes.
    reopen: () => mountTheProject(seeded.open, timer, width, (opened) => opened.settled()),
  };
  const driver = vitestBrowserDriver(undefined, 'page');
  return {
    ...seeded,
    folder,
    timer,
    stage,
    writer: projectWriterOn(driver, stage),
    sees: projectSeesOn(driver),
    settle: () => settleTheProject(timer),
  };
};

export const projectScenarioSteps = (driver: Driver) => {
  const timer = aFakeTimer();
  let seeded = seededWith(aProject(story()));
  const startingFrom = (project: SeededProject): Promise<void> => {
    seeded = seededWith(project);
    return mountTheProject(seeded.open, timer);
  };
  const opening: Opening = {
    fresh: () => startingFrom(aProject(story())),
    reopen: () => mountTheProject(seeded.open, timer),
  };
  const writer = projectWriterOn(driver, opening, startingFrom);
  return projectSteps(writer, projectSeesOn(driver));
};
