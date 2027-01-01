import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Locator, type Page } from '@playwright/test';
import type { Opening } from '../src/test-helpers/drivers/driver';
import { nodesIn, printing } from '../src/test-helpers/drivers/aria-tree';
import {
  openingANewProjectOn,
  playwrightDriver,
  theFirstScreenOn,
} from '../src/test-helpers/drivers/playwright.driver';
import type { SeededProject } from '../src/test-helpers/seed/seed';
import { appSeesOn, type AppSees } from '../src/ui/app.dsl';
import { opensWatchingTheGraph } from '../src/ui/project/graph/test-helpers/frames';
import { journeyOn, type Journey } from './journey.dsl';

export interface ContrastFinding {
  readonly target: string;
  readonly message: string;
}

export interface Fixture extends Journey {
  readonly sees: AppSees;
  contrastViolations(): Promise<readonly ContrastFinding[]>;
  contrastViolationsOnEveryCard(): Promise<readonly ContrastFinding[]>;
  contrastViolationsOnTheFocusedCard(): Promise<readonly ContrastFinding[]>;
  dragsTheRowOfAndHolds(piece: string, dx: number): Promise<void>;
  readonly theHeading: Locator;
  opensWatchingTheGraph(): Promise<readonly string[]>;
  descriptionOfTheCard(piece: string): Promise<string>;
  theKeysLine(): Promise<string>;
  theLinesOnTheCard(piece: string): Promise<readonly string[]>;
  theButtonsInTheActions(): Promise<readonly string[]>;
}

const openingOn = (page: Page): Opening => ({
  fresh: () => openingANewProjectOn(page),
  reopen: async () => {
    await page.goto('/');
    await theFirstScreenOn(page);
  },
});

const theKeyOlderVersionsKeptTheProjectUnder = 'working-title:project';

const startingFrom =
  (page: Page) =>
  async (project: SeededProject): Promise<void> => {
    await page.goto('/');
    await page.evaluate((stored) => localStorage.setItem(stored.key, stored.project), {
      key: theKeyOlderVersionsKeptTheProjectUnder,
      project: JSON.stringify({ ...project, folder: 'The Ferryman' }),
    });
    await page.goto('/');
    await theFirstScreenOn(page);
  };

const whenTheSavesHaveLanded = async (page: Page): Promise<void> => {
  await page.evaluate(async () => {
    const opening = indexedDB.open('working-title:projects');
    const opened = Promise.withResolvers<IDBDatabase>();
    opening.onsuccess = () => opened.resolve(opening.result);
    opening.onerror = () => opened.reject(opening.error);
    const database = await opened.promise;
    const name = database.objectStoreNames[0]!;
    const store = database.transaction(name).objectStore(name);
    const finished = Promise.withResolvers<void>();
    store.transaction.oncomplete = () => finished.resolve();
    store.transaction.onabort = () => finished.resolve();
    store.get(0);
    await finished.promise;
    database.close();
  });
};

const fixtureOn = (page: Page, treeRoot: 'main' | 'page'): Fixture => {
  const driver = playwrightDriver(page, treeRoot);
  const journey = journeyOn(driver, openingOn(page), startingFrom(page));

  const contrastOf = async (
    over: (scan: AxeBuilder) => AxeBuilder,
  ): Promise<readonly ContrastFinding[]> => {
    await expect
      .poll(async () => nodesIn(await driver.tree()).some((node) => node.role === 'group'), {
        message: 'the graph is drawn',
      })
      .toBe(true);
    const { violations } = await over(new AxeBuilder({ page }))
      .withRules(['color-contrast'])
      .analyze();
    return violations.flatMap((violation) =>
      violation.nodes.map((node) => ({
        target: node.target.join(' '),
        message: node.failureSummary ?? violation.help,
      })),
    );
  };

  return {
    ...journey,
    reloads: async () => {
      await whenTheSavesHaveLanded(page);
      await journey.reloads();
    },
    addsUnder: async (piece, child) => {
      await journey.addsUnder(piece, child);
      await expect(async () => {
        const current = nodesIn(await driver.tree()).find(({ current: marked }) => marked);
        expect(current?.name?.toLowerCase()).toContain(child);
      }).toPass();
    },
    sees: appSeesOn(driver),

    // shortcut: leaves out cards faded at rest, which are under 4.5:1 on purpose; remove the exclusion if the fade meets it.
    contrastViolations: () =>
      contrastOf((scan) =>
        scan.exclude(
          'fieldset[data-away]:not([data-away="0"], [data-lifted], :focus-visible, :has(:focus-visible))',
        ),
      ),
    contrastViolationsOnEveryCard: () => contrastOf((scan) => scan),
    contrastViolationsOnTheFocusedCard: () =>
      contrastOf((scan) => scan.include('fieldset:is(:focus-visible, :has(:focus-visible))')),

    dragsTheRowOfAndHolds: (piece, dx) => driver.dragAndHold(piece, dx),

    descriptionOfTheCard: async (piece) => {
      const client = await page.context().newCDPSession(page);
      const { nodes } = await client.send('Accessibility.getFullAXTree');
      await client.detach();
      const node = nodes.find((one) => one.role?.value === 'group' && one.name?.value === piece);
      if (node === undefined) throw new Error(`${piece}'s card is not in the accessibility tree`);
      return node.description?.value ?? '';
    },

    theKeysLine: async () => {
      const current = nodesIn(await driver.tree()).find(
        (node) => node.role === 'group' && node.current,
      )?.name;
      if (current === undefined) throw new Error('the graph draws no current piece');
      await driver.focus('group', current);
      const paragraph = nodesIn(await driver.tree()).findLast((node) => node.role === 'paragraph');
      if (paragraph === undefined) throw new Error(`${current}'s card prints no keys line`);
      return printing([paragraph])[0]!.trim();
    },

    theLinesOnTheCard: async (piece) => {
      const card = nodesIn(await driver.tree()).find(
        (node) => node.role === 'group' && node.name === piece,
      );
      if (card === undefined) throw new Error(`the page shows no card for ${piece}`);
      return nodesIn(card.children)
        .filter((node) => node.role === 'paragraph')
        .map((node) => node.text ?? '');
    },

    theButtonsInTheActions: async () => {
      const actions = nodesIn(await driver.tree()).find(
        (node) => node.role === 'group' && node.name === 'Actions',
      );
      if (actions === undefined) throw new Error('the page shows no actions');
      return nodesIn(actions.children)
        .filter((node) => node.role === 'button')
        .map((node) => node.name ?? '');
    },

    theHeading: driver.theHeading,
    opensWatchingTheGraph: () => opensWatchingTheGraph(page),
  };
};

export const test = base.extend<{ writer: Fixture; treeRoot: 'main' | 'page' }>({
  treeRoot: ['main', { option: true }],
  page: async ({ page }, use, testInfo) => {
    const dir = process.env.COVERAGE_DIR;
    if (!dir) {
      await use(page);
      return;
    }
    // shortcut: Playwright says resetOnNavigation false may still reset on a navigation (https://playwright.dev/docs/api/class-coverage#coverage-start-js-coverage), so a journey that navigates may lose coverage, until a journey is shown to lose some.
    await page.coverage.startJSCoverage({ resetOnNavigation: false });
    try {
      await use(page);
    } finally {
      const coverage = await page.coverage.stopJSCoverage();
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, `${testInfo.testId}.json`), JSON.stringify(coverage));
    }
  },
  writer: async ({ page, treeRoot }, use) => {
    await use(fixtureOn(page, treeRoot));
  },
});

export { expect } from '@playwright/test';
