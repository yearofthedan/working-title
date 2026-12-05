import { afterEach, describe, expect, it } from 'vite-plus/test';
import { commands } from 'vite-plus/test/browser';
import { settled } from '../test-helpers/drivers/driver';
import { laidOut } from '../test-helpers/staging/graph-page';
import { playScenarioFiles } from './project/test-helpers/scenario-entry';
import { aProject, beat, inMemory, story } from '../test-helpers/seed/seed';
import { theProjectsFolderName } from './test-helpers/folders';
import { thePage } from '../test-helpers/staging/staging';
import { vitestBrowserDriver } from './test-helpers/vitest-browser.driver';
import { theCard } from './project/graph/card/card.test-page';
import { yourProjects } from './your-projects/your-projects.test-page';
import { startApp } from '../app';
import {
  startUpScenarioHarness,
  startUpScenarioSteps,
  pageWith,
  theAppWaitingForANewVersion,
  theAppWithoutAProject,
} from './start-up.harness';
import { theHeader, thePageHolds } from './project/project.test-page';
import { leftOf, rightOf } from './project/test-helpers/measures';
import { aPageWithoutAMain, fading } from './project/test-helpers/staging';

describe('starting the app', () => {
  it('refuses a page with no main', async () => {
    await expect(startApp(aPageWithoutAMain())).rejects.toThrow('the page has no <main>');
  });

  it('places the banner before the main', async () => {
    await theAppWithoutAProject().stage.fresh();

    expect(thePageHolds()).toEqual(['header', 'main']);
  });

  it('shows the app’s title in the header before the first screen is ready', async () => {
    const page = await thePage(1440);
    const loading = Promise.withResolvers<undefined>();
    const started = startApp(page, {
      store: { load: () => loading.promise, save: async () => undefined },
    });

    await expect.element(theHeader().heading).toHaveTextContent('working-title');

    loading.resolve(undefined);
    (await started)();
  });
});

describe('a new version waiting', () => {
  it('shows the writer a way to reload on the first screen once a new version is ready to run', async () => {
    const waiting = Promise.withResolvers<void>();
    await theAppWaitingForANewVersion({ waiting: waiting.promise, reload: () => undefined });
    await expect.element(yourProjects().question.screen).toBeInTheDocument();

    const { notice, noticeReload } = theHeader();
    await expect.element(notice).toBeEmptyDOMElement();
    await expect.element(noticeReload).not.toBeInTheDocument();

    waiting.resolve();

    await expect.element(notice).toHaveTextContent('A new version is ready. Reload');
    await expect.element(noticeReload).toBeInTheDocument();
  });

  it('keeps the path beside the project’s name, ahead of the notice', async () => {
    const waiting = Promise.withResolvers<void>();
    const store = inMemory();
    await store.save(aProject(story()));
    await theAppWaitingForANewVersion({ waiting: waiting.promise, reload: () => undefined }, store);
    waiting.resolve();
    const { path, notice } = theHeader();
    await expect.element(notice).toHaveTextContent('A new version is ready. Reload');

    expect(rightOf(path.element())).toBeLessThan(leftOf(notice.element()));
  });
});

describe('the fade between screens', () => {
  it('fades nothing when the app opens asking where to keep the projects', async () => {
    const { writer } = theAppWithoutAProject();

    await writer.opensANewProject();

    await laidOut();
    expect(fading()).toEqual([]);
  });

  it('leaves the focus in the story’s one-sentence summary once the fade has ended', async () => {
    const { writer } = theAppWithoutAProject();
    await writer.opensANewProject();
    await writer.choosesAFolder();
    await writer.startsAProject();
    const summary = theCard('The story').field('One-sentence summary');

    await writer.presses('Enter');
    await expect.element(summary).toBeInTheDocument();
    await settled();

    await expect.element(summary).toHaveFocus();
  });

  it('takes the keys the writer types as the new screen arrives', async () => {
    const { writer } = theAppWithoutAProject();
    await writer.opensANewProject();
    await writer.choosesAFolder();
    await writer.startsAProject();
    const summary = theCard('The story').field('One-sentence summary');

    await writer.presses('Enter');
    await expect.element(summary).toBeInTheDocument();

    for (const key of 'Maren') await writer.presses(key);

    await expect.element(summary).toHaveValue('Maren');
  });

  describe('under reduced motion', () => {
    afterEach(async () => {
      await commands.emulateReducedMotion('no-preference');
    });

    it('moves nothing as the writer chooses a folder', async () => {
      const { writer } = theAppWithoutAProject();
      await commands.emulateReducedMotion('reduce');
      await writer.opensANewProject();

      await writer.choosesAFolder();

      await expect
        .element(yourProjects().list(theProjectsFolderName).startAProject)
        .toBeInTheDocument();
      await laidOut();

      expect(fading()).toEqual([]);
    });
  });
});

describe('what the app keeps', () => {
  it('writes nothing to storage', async () => {
    const { stage, store, writer } = pageWith(aProject(story(beat(), beat())));
    await stage.fresh();
    await writer.types("Maren finds the ship's log", {
      piece: 'Beat 2',
      facet: 'One-sentence summary',
    });
    const before = await store.load();
    expect(before).not.toBeUndefined();

    await writer.moves('→');
    await writer.moves('↑');
    await writer.clicks('Beat 1');

    expect(await store.load()).toBe(before);
  });

  it('opens on the story when the page is drawn again', async () => {
    const { stage, writer } = pageWith(aProject(story(beat())));
    await stage.fresh();
    await writer.clicks('Beat 1');
    await expect.element(theCard('Beat 1').card).toBeCurrent();

    await stage.reopen();

    await expect.element(theCard('The story').card).toBeCurrent();
  });

  it('opens with nothing beside the graph when the page is drawn again', async () => {
    const { stage, writer, sees } = pageWith(aProject(story(beat())));
    await stage.fresh();
    await writer.opensBeside('Beat 1');
    await settled();

    await stage.reopen();

    await sees.noPanelIsOpen();
  });

  it('saves a sentence typed into a card after clicking it, read back by a fresh page', async () => {
    const { stage, writer } = pageWith(aProject(story(beat())));
    await stage.fresh();
    const sentence = "Maren finds the ship's log";
    await writer.types(sentence, { piece: 'Beat 1', facet: 'One-sentence summary' });

    await stage.reopen();
    await writer.clicks('Beat 1');

    await expect.element(theCard('Beat 1').field('One-sentence summary')).toHaveValue(sentence);
  });
});

describe('the page drawn again', () => {
  it('lets the writer choose the folder the app was staged with after the app opens again', async () => {
    const { stage, writer } = theAppWithoutAProject();
    await stage.fresh();

    await stage.reopen();
    await writer.choosesAFolder();

    await expect
      .element(yourProjects().list(theProjectsFolderName).startAProject)
      .toBeInTheDocument();
  });

  it('gives the chosen folder from the path the harness holds when the page is drawn again', async () => {
    const { stage, reopen, staged } = startUpScenarioHarness(
      vitestBrowserDriver(undefined, 'page'),
    );
    await stage(1440, { store: inMemory() });

    await reopen();
    await staged.choosesTheFolderNamed('Elsewhere');

    await expect.element(yourProjects().list('Elsewhere').startAProject).toBeInTheDocument();
  });
});

const files = import.meta.glob<string>('/src/ui/scenarios/*.approved.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

playScenarioFiles(files, () => vitestBrowserDriver(undefined, 'page'), startUpScenarioSteps);
