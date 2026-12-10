import { type Locator, type Page } from '@playwright/test';
import { merging, parsing, type AriaNode } from './aria-tree';
import {
  clicking,
  farEnoughToReachTheEnd,
  linesOf,
  marksIn,
  settled,
  typing,
  wholeNameAnyCase,
  type ReloadingDriver,
  type Within,
} from './driver';
import type { Role } from './narrowing';

export const projectStorageKey = 'working-title:project';

export interface PlaywrightDriver extends ReloadingDriver {
  readonly theHeaderHeading: Locator;
}

export const openingANewProjectOn = async (page: Page): Promise<void> => {
  await page.addInitScript(() => {
    window.showDirectoryPicker = async () => {
      const root = await navigator.storage.getDirectory();
      return await root.getDirectoryHandle('Writing', { create: true });
    };
  });
  await page.goto('/');
  const project = page.getByRole('navigation', { name: 'Where you are' });
  if ((await page.evaluate((key) => localStorage.getItem(key), projectStorageKey)) !== null) {
    await project.waitFor();
    return;
  }
  await page.getByRole('button', { name: 'Choose a folder…', exact: true }).click();
  await page.getByRole('button', { name: 'Start a project', exact: true }).click();
  await page.keyboard.press('Enter');
  await project.waitFor();
};

export const playwrightDriver = (page: Page, reads: 'main' | 'page' = 'main'): PlaywrightDriver => {
  const rootIn = (within?: Within) =>
    within === undefined
      ? page
      : page.getByRole(within.role, { name: wholeNameAnyCase(within.name) });
  const found = (role: Role, name: string, within?: Within) =>
    rootIn(within).getByRole(role, { name: wholeNameAnyCase(name) });
  const tree = async (markFocus = false): Promise<readonly AriaNode[]> => {
    await page.evaluate(settled);
    const wholePage = reads === 'page';
    const pane = wholePage ? undefined : await page.getByRole('main').elementHandle();
    const { focus, current } = await page.evaluate(marksIn, pane);
    return merging(
      parsing(linesOf(await (wholePage ? page : page.getByRole('main')).ariaSnapshot())),
      { focus: markFocus ? focus : undefined, current },
    );
  };
  return {
    reload: async () => {
      await page.reload();
    },
    press: async (key) => {
      await page.keyboard.press(key);
    },
    click: clicking(page),
    focus: async (role, name, within) => {
      await found(role, name, within).focus();
    },
    hover: async (role, name, within) => {
      await found(role, name, within).hover();
    },
    scrollToTheEnd: async (role, name, within) => {
      await found(role, name, within).hover();
      await page.mouse.wheel(0, farEnoughToReachTheEnd);
    },
    type: typing(page),
    clickAway: async () => {
      await page.mouse.click(0, 0);
    },
    value: async (label, within) =>
      rootIn(within).getByLabel(wholeNameAnyCase(label)).first().inputValue(),
    focusIs: async (role, name, within) =>
      found(role, name, within)
        .first()
        .evaluate((element) => element === document.activeElement),
    tree,
    theHeaderHeading: page.getByRole('heading', { level: 1 }),
  };
};
