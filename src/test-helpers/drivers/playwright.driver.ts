import { type Locator, type Page } from '@playwright/test';
import { merging, parsing, type AriaNode } from './aria-tree';
import {
  clicking,
  farEnoughToReachTheEnd,
  linesOf,
  marksIn,
  settled,
  stepsInADrag,
  typing,
  wholeNameAnyCase,
  type ReloadingDriver,
  type Within,
} from './driver';
import type { Role } from './narrowing';

export interface PlaywrightDriver extends ReloadingDriver {
  readonly theHeading: Locator;
  dragAndHold(name: string, dx: number): Promise<void>;
}

const whatOpensFirstOn = (
  page: Page,
): { readonly project: Locator; readonly choosing: Locator } => ({
  project: page.getByRole('main').getByRole('group').first(),
  choosing: page.getByRole('button', { name: 'Choose a folder…', exact: true }),
});

export const theFirstScreenOn = async (page: Page): Promise<void> => {
  const { project, choosing } = whatOpensFirstOn(page);
  await project.or(choosing).waitFor();
};

export const openingANewProjectOn = async (page: Page): Promise<void> => {
  await page.addInitScript(() => {
    window.showDirectoryPicker = async () => {
      const root = await navigator.storage.getDirectory();
      return await root.getDirectoryHandle('Writing', { create: true });
    };
  });
  await page.goto('/');
  await theFirstScreenOn(page);
  const { project, choosing } = whatOpensFirstOn(page);
  if (await project.isVisible()) return;
  await choosing.click();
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
      await theFirstScreenOn(page);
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
    scrollSideways: async (role, name, dx, within) => {
      await found(role, name, within).hover();
      await page.mouse.wheel(dx, 0);
    },
    drag: async (from, onto, at) => {
      await found(from.role, from.name, from.within).dragTo(found(onto.role, onto.name), {
        steps: stepsInADrag,
        ...(at === undefined ? {} : { sourcePosition: at.from, targetPosition: at.onto }),
      });
    },
    rightPress: async (on, releasedOver) => {
      await found(on.role, on.name, on.within).hover();
      await page.mouse.down({ button: 'right' });
      await found(releasedOver.role, releasedOver.name).hover();
      await page.mouse.up({ button: 'right' });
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
    theHeading: page.getByRole('heading', { level: 1 }),
    dragAndHold: async (name, dx) => {
      const box = await page.getByRole('heading', { name, exact: true }).boundingBox();
      if (box === null) throw new Error(`${name} is not drawn`);
      const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(from.x + dx, from.y, { steps: 5 });
    },
  };
};
