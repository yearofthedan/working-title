import { expect, type BrowserContext, type Page } from '@playwright/test';
import type { Opening } from '../src/test-helpers/drivers/driver';
import {
  openingANewProjectOn,
  playwrightDriver,
  theFirstScreenOn,
  type PlaywrightDriver,
} from '../src/test-helpers/drivers/playwright.driver';
import type { Evidence, StepAction } from '../src/test-helpers/runner/steps';
import { theChoiceNamed, type AppSees, type AppWriter } from '../src/ui/app.dsl';

export interface Windows {
  readonly driver: PlaywrightDriver;
  readonly opening: Opening;
  openAnother(): Promise<void>;
  named(which: string): Page;
}

const theWindows = ['first', 'second'];

export const windowsOn = (
  context: BrowserContext,
  first: Page,
  reads: 'main' | 'page',
): Windows => {
  const pages: Page[] = [first];
  let current = 0;
  const driver = Object.assign({}, playwrightDriver(first, reads));
  const follow = (): void => {
    Object.assign(driver, playwrightDriver(pages[current]!, reads));
  };
  const opening: Opening = {
    fresh: () => openingANewProjectOn(pages[current]!),
    reopen: async () => {
      await pages[current]!.goto('/');
      await theFirstScreenOn(pages[current]!);
    },
  };

  return {
    driver,
    opening,
    openAnother: async () => {
      pages.push(await context.newPage());
      current = pages.length - 1;
      follow();
      await opening.fresh();
    },
    named: (which) => {
      const at = theWindows.indexOf(which);
      const page = pages[at];
      if (page === undefined) throw new Error(`there is no open ${which} window`);
      current = at;
      follow();
      return page;
    },
  };
};

const aProjectTitled = async (writer: AppWriter, title: string): Promise<void> => {
  await writer.opensANewProject();
  await writer.goesBackToYourProjects();
  await writer.startsAProjectTitled(title);
};

export const windowSteps = (
  writer: AppWriter,
  sees: AppSees,
  windows: Windows,
): Record<string, StepAction> => {
  const saidInThe = async (which: string, text: string): Promise<Evidence> => {
    windows.named(which);
    await expect(async () => await sees.says(text)).toPass();
    return await sees.says(text);
  };

  return {
    'the writer has a project titled "{title}" open in one window': async ({ title }) => {
      windows.named('first');
      await aProjectTitled(writer, title);
    },
    'the writer has a project titled "{title}" open in two windows, the second opened last':
      async ({ title }) => {
        windows.named('first');
        await aProjectTitled(writer, title);
        await windows.openAnother();
      },
    'the writer has a project titled "{title}" open in one window and "{other}" in a second':
      async ({ title, other }) => {
        windows.named('first');
        await aProjectTitled(writer, title);
        await windows.openAnother();
        await aProjectTitled(writer, other);
      },
    'opens the app in a second window': () => windows.openAnother(),
    'the writer reloads the {window} window': async ({ window: which }) => {
      windows.named(which);
      await windows.driver.reload();
    },
    'the writer adds a {child} in the {window} window': async ({ child, window: which }) => {
      windows.named(which);
      await writer.addsUnder('the story', child);
    },
    'types "{text}" as {piece}\'s {facet} in the {window} window': async ({
      text,
      piece,
      facet,
      window: which,
    }) => {
      windows.named(which);
      await writer.types(text, { piece, facet });
    },
    'chooses "{choice}" in the {window} window': async ({ choice, window: which }) => {
      windows.named(which);
      await theChoiceNamed(writer, choice);
    },
    'the {window} window says "{text}"': ({ window: which, text }) => saidInThe(which, text),
    '{piece}\'s {facet} on its card in the {window} window reads "{text}"': ({
      piece,
      facet,
      text,
      window: which,
    }) => {
      windows.named(which);
      return sees.readsOnTheCard(piece, facet, text);
    },
    'the {window} window\'s heading names the project "{title}"': ({ window: which, title }) => {
      windows.named(which);
      return sees.namesTheProject(title);
    },
    'the {window} window\'s heading still names the project "{title}"': ({
      window: which,
      title,
    }) => {
      windows.named(which);
      return sees.namesTheProject(title);
    },
  };
};
