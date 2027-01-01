import { expect } from 'vite-plus/test';
import * as browser from 'vite-plus/test/browser';
import { type Driver, type Opening } from '../test-helpers/drivers/driver';
import { inMemory, preferencesInMemory, type SeededProject } from '../test-helpers/seed/seed';
import {
  aPickerGivingAFolderWithPermission,
  aPickerGivingWhatIsStaged,
  anEmptyFolderNamed,
  type FolderPermission,
} from '../test-helpers/folders/folders';
import { aHandleStore } from '../test-helpers/folders/handles';
import { thePage } from '../test-helpers/staging/staging';
import { openTheApp, reopenTheApp, type Staging } from '../test-helpers/staging/the-app';
import { vitestBrowserDriver } from './test-helpers/vitest-browser.driver';
import { onADrivenClock, pauseTheWriter, settleTheWriting } from './test-helpers/settling';
import { type NewVersion } from './notification/notification.dom';
import {
  appSeesOn,
  appSteps,
  appWriterOn,
  type AppSees,
  type AppWriter,
  type Staged,
} from './app.dsl';
import { theFolderConnection } from './folder-connection/folder-connection.page-object';
import { yourProjects } from './your-projects/your-projects.page-object';
import { theMissingFolder } from './missing-folder/missing-folder.page-object';
import { theHeading } from './project/heading/heading.page-object';
import {
  aFolderHoldingProjects,
  theProjectsFolderMovedTo,
  theProjectsFolderName,
} from './test-helpers/folders';

const stagingTheAppAt = async (
  where: () => readonly string[],
  width: number,
  on: Staging,
  picker = aPickerGivingWhatIsStaged(where),
): Promise<void> => {
  await anEmptyFolderNamed(theProjectsFolderName);
  await thePage(width);
  await openTheApp(document, onADrivenClock(on), picker);
};

const theFolderThePickerGives = (): readonly string[] => [theProjectsFolderName];

const theOneHeadingOnThePage = browser.page.getByRole('heading', { level: 1, includeHidden: true });

const theProjectIsDrawn = async (name: string): Promise<void> => {
  await expect.element(theHeading().path).toBeInTheDocument();
  await expect.element(theOneHeadingOnThePage).toHaveTextContent(name);
};

const reachingYourProjects = async (driver: Driver): Promise<void> => {
  await driver.click('button', 'Choose a folder…');
  await expect
    .element(yourProjects().list(theProjectsFolderName).startAProject)
    .toBeInTheDocument();
};

const reachingTheProject = async (driver: Driver): Promise<void> => {
  await reachingYourProjects(driver);
  await driver.click('button', 'Start a project');
  await driver.press('Enter');
  await theProjectIsDrawn('Untitled project');
};

const settlingOnTheProject = (writer: AppWriter): AppWriter => ({
  ...writer,
  startsAProjectTitled: async (title) => {
    await writer.startsAProjectTitled(title);
    await theProjectIsDrawn(title);
  },
  startsAProjectWithNoTitle: async () => {
    await writer.startsAProjectWithNoTitle();
    await theProjectIsDrawn('Untitled project');
  },
  opensTheProject: async (title) => {
    await writer.opensTheProject(title);
    await theProjectIsDrawn(title);
  },
  goesBackToYourProjects: async () => {
    await writer.goesBackToYourProjects();
    await expect.element(yourProjects().heading).toHaveTextContent('Your projects');
  },
});

const stagedTheWritersMachine = (
  driver: Driver,
  writer: AppWriter,
  stages: {
    readonly at: (...segments: readonly string[]) => void;
    readonly stage: (width: number, on: Staging) => Promise<void>;
    readonly reload: () => Promise<void>;
    readonly clear: () => Promise<void>;
    readonly permission: FolderPermission;
    readonly withNoFolderPicker: () => void;
  },
): Staged => {
  const stage = async (on: Staging): Promise<void> => {
    stages.at(theProjectsFolderName);
    await stages.stage(1440, on);
  };

  let asksOnceClosed = false;

  return {
    hasABrowserThatAsksAgain: async () => {
      asksOnceClosed = true;
    },
    hasClosedAndOpenedTheApp: async () => {
      if (asksOnceClosed) stages.permission.now = 'prompt';
      await stages.reload();
    },
    hasMovedTheProjectsFolder: async () => {
      await settleTheWriting();
      await theProjectsFolderMovedTo('Moved');
    },
    reconnectsTheProjectsFolder: async (answer) => {
      stages.permission.answer = answer;
      await writer.reconnectsTheProjectsFolder();
      await expect.element(yourProjects().connection.reconnect).not.toBeInTheDocument();
    },
    reconnectsTheProject: async (answer) => {
      stages.permission.answer = answer;
      await writer.clicksReconnect();
      await expect.element(theFolderConnection().reconnect).not.toBeInTheDocument();
    },
    pauses: async () => {
      await pauseTheWriter();
      await expect.element(theMissingFolder().retry).toBeInTheDocument();
    },
    hasNotChosenWhereToKeepProjects: () => stage({ store: inMemory() }),
    hasABrowserThatCannotKeepProjectsInAFolder: async () => {
      stages.withNoFolderPicker();
      await stage({ store: inMemory() });
    },
    anEmptyFolderNamed: async (name) => {
      await anEmptyFolderNamed(name);
    },
    aFolderHoldingTheProjects: async (name, titles) => {
      await aFolderHoldingProjects(name, titles);
    },
    keepsProjectsInAFolderHolding: async (titles) => {
      await stage({ store: inMemory() });
      await aFolderHoldingProjects(theProjectsFolderName, titles);
      await reachingYourProjects(driver);
    },
    hasStartedAProjectTitled: async (title) => {
      await stage({ store: inMemory() });
      await reachingYourProjects(driver);
      await writer.startsAProjectTitled(title);
    },
    hasStartedAProjectTitledWithTwoBeats: async (title) => {
      await stage({ store: inMemory() });
      await reachingYourProjects(driver);
      await writer.startsAProjectTitled(title);
      await writer.addsUnder('the story', 'beat');
      await writer.addsUnder('the story', 'beat');
    },
    hasReloadedTheApp: () => stages.reload(),
    hasClearedTheBrowsersData: async () => {
      await settleTheWriting();
      await stages.clear();
    },
    choosesTheFolderNamed: async (name) => {
      stages.at(name);
      await writer.choosesAFolder();
      await expect.element(yourProjects().list(name).screen).toBeInTheDocument();
    },
    choosesTheProjectFolder: async (title) => {
      stages.at(theProjectsFolderName, title);
      await aFolderHoldingProjects(theProjectsFolderName, [title]);
      await writer.choosesAFolder();
      await expect
        .element(yourProjects().question.refusal)
        .toHaveTextContent(
          `“${title}” is a project's own folder, so it can't hold other projects. Choose the folder it sits in instead.`,
        );
    },
  };
};

export const appScenarioHarness = (driver: Driver) => {
  const path: string[] = [theProjectsFolderName];
  let handles = aHandleStore();
  const where = (): readonly string[] => path;
  const at = (...segments: readonly string[]): void => {
    path.splice(0, path.length, ...segments);
  };
  const permission: FolderPermission = { now: 'granted', answer: 'granted' };
  let picker = aPickerGivingAFolderWithPermission(where, permission);
  const stage = (width: number, on: Staging): Promise<void> =>
    stagingTheAppAt(where, width, { ...on, handles }, picker);
  const reopen = (): Promise<void> => reopenTheApp(picker, onADrivenClock({ handles }));
  const clear = (): Promise<void> => {
    handles = aHandleStore();
    return reopenTheApp(
      picker,
      onADrivenClock({ handles, store: inMemory(), preferences: preferencesInMemory() }),
    );
  };
  const writer = appWriterOn(
    driver,
    {
      fresh: async () => {
        await stage(1440, { store: inMemory() });
        await reachingTheProject(driver);
      },
      reopen,
    },
    async (project: SeededProject) => {
      const store = inMemory();
      await store.save(project);
      await stage(1440, { store });
    },
  );
  const settling = settlingOnTheProject(writer);
  return {
    at,
    stage,
    reopen,
    writer: settling,
    sees: appSeesOn(driver),
    staged: stagedTheWritersMachine(driver, settling, {
      at,
      stage,
      reload: reopen,
      clear,
      permission,
      withNoFolderPicker: () => {
        picker = {};
      },
    }),
  };
};

export const appScenarioSteps = (driver: Driver) => {
  const { writer, sees, staged } = appScenarioHarness(driver);
  return appSteps(writer, sees, staged);
};

export const theAppWithoutAProject = (
  on: Staging = {},
  picker = aPickerGivingWhatIsStaged(theFolderThePickerGives),
): { stage: Opening; writer: AppWriter; sees: AppSees } => {
  const driver = vitestBrowserDriver(undefined, 'page');
  const handles = aHandleStore();
  const stage: Opening = {
    fresh: () =>
      stagingTheAppAt(theFolderThePickerGives, 1440, { store: inMemory(), handles, ...on }, picker),
    reopen: () => reopenTheApp(picker, onADrivenClock({ handles, ...on })),
  };
  return {
    stage,
    writer: settlingOnTheProject(appWriterOn(driver, stage)),
    sees: appSeesOn(driver),
  };
};

export const theAppWaitingForANewVersion = (
  newVersion: NewVersion,
  store = inMemory(),
): Promise<void> => theAppWithoutAProject({ newVersion, store }).stage.fresh();

export const pageWith = (
  project: SeededProject,
  width = 1440,
  store = inMemory(),
  handles?: Staging['handles'],
) => {
  const driver = vitestBrowserDriver(undefined, 'page');
  const stage: Opening = {
    fresh: async () => {
      if ((await store.load()) === undefined) {
        await store.save(project);
      }
      await stagingTheAppAt(theFolderThePickerGives, width, {
        store,
        ...(handles === undefined ? {} : { handles }),
      });
    },
    reopen: () =>
      reopenTheApp(aPickerGivingWhatIsStaged(theFolderThePickerGives), onADrivenClock({})),
  };
  return {
    stage,
    writer: appWriterOn(driver, stage),
    sees: appSeesOn(driver),
    store,
  };
};
