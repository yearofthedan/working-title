import { afterEach, describe, expect, it } from 'vite-plus/test';
import { commands } from 'vite-plus/test/browser';
import { settled, type Opening } from '../test-helpers/drivers/driver';
import {
  aChosenFolderAt,
  aPickerGivingAFolderTheBrowserAsksAbout,
  theEntriesIn,
  theFolderAt,
  writingIn,
} from '../test-helpers/folders/folders';
import { aHandleStore } from '../test-helpers/folders/handles';
import { laidOut } from '../test-helpers/staging/graph-page';
import { playScenarioFiles } from './project/test-helpers/scenario-entry';
import { aProject, beat, inMemory, story } from '../test-helpers/seed/seed';
import {
  aFolderHoldingProjects,
  theProjectsFolder,
  theProjectsFolderName,
} from './test-helpers/folders';
import { thePage } from '../test-helpers/staging/staging';
import { holdingTheFonts } from './test-helpers/fonts';
import { settleTheWriting } from './test-helpers/settling';
import { vitestBrowserDriver } from './test-helpers/vitest-browser.driver';
import { theCard } from './project/graph/card/card.page-object';
import { theBrowsersProjects, yourProjects } from './your-projects/your-projects.page-object';
import { startApp } from '../app';
import {
  appScenarioHarness,
  appScenarioSteps,
  pageWith,
  theAppWaitingForANewVersion,
  theAppWithoutAProject,
} from './app.harness';
import { filesIn, type AppWriter } from './app.dsl';
import { headingWriterOn } from './project/heading/heading.dsl';
import { yourProjectsWriterOn } from './your-projects/your-projects.dsl';
import { theAppActions } from './app-actions/app-actions.page-object';
import { thePanelOn } from './project/panel/panel.page-object';
import { theGraph } from './project/graph/graph.page-object';
import { theHeading } from './project/heading/heading.page-object';
import { thePageHolds } from './project/project.page-object';
import { theBanner } from './banner/banner.page-object';
import { theOpenedFromTheFolder } from './opened-from-the-folder/opened-from-the-folder.page-object';
import { theNotification } from './notification/notification.page-object';
import { theFolderConnection } from './folder-connection/folder-connection.page-object';
import { theMissingFolder } from './missing-folder/missing-folder.page-object';
import { theOpenElsewhere } from './open-elsewhere/open-elsewhere.page-object';
import { bottomOf, heightOf, leftOf, rightOf, topOf } from './project/test-helpers/measures';
import { easesOut } from './project/test-helpers/frames';
import { theViewport } from './project/test-helpers/staging';
import {
  aPageWithoutAMain,
  bringMovesToTheirLastMoment,
  fading,
  finishMoves,
  holdMoves,
  holdNewMovesAtTheirStart,
  moving,
  partWay,
} from './test-helpers/staging';

describe('starting the app', () => {
  it('refuses a page with no main', async () => {
    await expect(startApp(aPageWithoutAMain())).rejects.toThrow('the page has no <main>');
  });

  it('places the banner and the heading before the main, and the actions after it', async () => {
    await theAppWithoutAProject().stage.fresh();

    expect(thePageHolds()).toEqual(['status', 'header', 'main', 'group']);
  });

  it('shows the app’s title in the heading before the first screen is ready', async () => {
    const page = await thePage(1440);
    const loading = Promise.withResolvers<undefined>();
    const started = startApp(page, {
      store: { ...inMemory(), load: () => loading.promise },
    });

    await expect.element(yourProjects().heading).toHaveTextContent('working-title');

    loading.resolve(undefined);
    (await started).stop();
  });
});

describe('a new version waiting', () => {
  it('puts the notification into the banner’s region, already on the page and empty', async () => {
    const waiting = Promise.withResolvers<void>();
    await theAppWaitingForANewVersion({ waiting: waiting.promise, reload: () => undefined });
    const { region } = theBanner();
    await expect.element(region).toBeEmptyDOMElement();
    const alreadyThere = region.element();

    waiting.resolve();

    await expect.element(region).toHaveTextContent('A new version is ready. Reload Dismiss');
    expect(region.element()).toBe(alreadyThere);
  });

  it('shows the notification above the heading', async () => {
    const waiting = Promise.withResolvers<void>();
    const store = inMemory();
    await store.save(aProject(story()));
    await theAppWaitingForANewVersion({ waiting: waiting.promise, reload: () => undefined }, store);
    waiting.resolve();
    const { heading } = theHeading();
    const { notification } = theNotification();
    await expect.element(notification).toHaveTextContent('A new version is ready. Reload Dismiss');

    expect(topOf(notification.element())).toBeLessThan(topOf(heading.element()));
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
    await writer.clicks('The story');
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

  it('keeps one heading and one notification when the page is drawn again', async () => {
    const waiting = Promise.withResolvers<void>();
    const { stage } = theAppWithoutAProject({
      newVersion: { waiting: waiting.promise, reload: () => undefined },
    });
    await stage.fresh();

    await stage.reopen();

    expect(thePageHolds()).toEqual(['status', 'header', 'main', 'group']);
  });

  it('gives the chosen folder from the path the harness holds when the page is drawn again', async () => {
    const { stage, reopen, staged } = appScenarioHarness(vitestBrowserDriver(undefined, 'page'));
    await stage(1440, { store: inMemory() });

    await reopen();
    await staged.choosesTheFolderNamed('Elsewhere');

    await expect.element(yourProjects().list('Elsewhere').startAProject).toBeInTheDocument();
  });
});

describe('the beats under the story’s paragraph', () => {
  const twoLines =
    'She rows out before first light with the chart weighted under a stone, and finds a buoy ringing a bell nobody hung there.';
  const fiveSentences =
    "A widowed lighthouse keeper trades the last of her winter fuel for a stranger's chart of the sound. Following it, she finds a bell buoy nobody hung and a log showing her husband's boat was sent out on purpose. The harbourmaster burns the log and has her light decommissioned. She rows out alone to the wreck and the storm takes her boat. She relights the lamp from the rocks and the whole harbour sees what lies under it.";
  const written = aProject({
    ...story(
      ...Array.from({ length: 5 }, () => ({
        ...beat(),
        facets: { 'one-sentence-summary': twoLines },
      })),
    ),
    facets: { 'one-sentence-summary': twoLines, 'one-paragraph-summary': fiveSentences },
  });

  it('stay whole in a small window while the panel is closed', async () => {
    const { stage } = pageWith(written, 1100);
    await stage.fresh();
    await theViewport(1100, 700);
    await laidOut();
    await settled();

    const { pane } = theGraph();
    const row = theCard('Beat 1').card.element();
    await expect.element(theCard('The story').field('One-paragraph summary')).toBeVisible();
    expect(topOf(row)).toBeGreaterThanOrEqual(topOf(pane.element()));
    expect(bottomOf(row)).toBeLessThanOrEqual(bottomOf(pane.element()));
  });

  it('come whole into view with Tab when the panel leaves them cut off', async () => {
    const { stage, writer } = pageWith(written, 1100);
    await stage.fresh();
    await theViewport(1100, 700);
    await writer.opensBeside('The story');
    await laidOut();
    await settled();

    const row = theCard('Beat 1').card.element();
    expect(bottomOf(row)).toBeGreaterThan(bottomOf(theGraph().pane.element()));
    await writer.putsTheFocusOnTheCardOf('The story');
    await writer.tabsForward();

    await expect.element(theCard('Beat 1').nameButton).toHaveFocus();
    expect(bottomOf(row)).toBeLessThanOrEqual(bottomOf(theGraph().pane.element()));
  });
});

describe('hiding help', () => {
  const theSentence = 'One-sentence summary';
  const theStorysLine = 'Your whole story in one line, under about 25 words.';
  const theBeatsLine = 'What changes in this part of the story, in one sentence.';

  it('takes what a field asks for off the card and the panel, and brings it back', async () => {
    const { stage, writer } = pageWith(aProject(story(beat())));
    await stage.fresh();
    await writer.opensBeside('Beat 1');
    await settled();
    const card = theCard('Beat 1');
    const panel = thePanelOn('Beat 1');
    await expect.element(card.guidance(theBeatsLine)).toBeVisible();
    await expect.element(panel.guidance(theBeatsLine)).toBeVisible();

    await writer.hidesHelp();

    for (const place of [card, panel]) {
      await expect.element(place.guidance(theBeatsLine)).not.toBeVisible();
      await expect.element(place.field(theSentence)).not.toHaveAttribute('aria-describedby');
    }

    await writer.showsHelp();

    for (const place of [card, panel]) {
      await expect.element(place.guidance(theBeatsLine)).toBeVisible();
      await expect.element(place.field(theSentence)).toHaveAccessibleDescription(theBeatsLine);
    }
  });

  const switches = [
    {
      what: 'hiding help',
      before: () => Promise.resolve(),
      change: (writer: AppWriter) => writer.hidesHelp(),
      back: (writer: AppWriter) => writer.showsHelp(),
    },
    {
      what: 'showing help',
      before: (writer: AppWriter) => writer.hidesHelp(),
      change: (writer: AppWriter) => writer.showsHelp(),
      back: (writer: AppWriter) => writer.hidesHelp(),
    },
  ];

  const placesOnTheCard = (): readonly number[] => {
    const { card, field, label } = theCard('The story');
    const parts = [card, label, field(theSentence)].map((part) => part.element());
    return [...parts.map(topOf), ...parts.map(bottomOf)];
  };
  const farthestApart = (some: readonly number[], others: readonly number[]): number =>
    Math.max(...some.map((edge, at) => Math.abs(edge - others[at]!)));
  const atRest = async (): Promise<void> => {
    await settled();
    await laidOut();
    await settled();
  };

  it.each(switches)(
    'eases the current card and the words on it to their new places on $what',
    async ({ before, change }) => {
      const { stage, writer } = pageWith(aProject(story(beat())));
      await stage.fresh();
      await before(writer);
      await atRest();
      const from = placesOnTheCard();

      await change(writer);

      expect(holdNewMovesAtTheirStart()).toBeGreaterThan(0);
      expect(farthestApart(from, placesOnTheCard())).toBeLessThan(1);
      bringMovesToTheirLastMoment();
      const arriving = placesOnTheCard();
      finishMoves();
      await atRest();
      expect(farthestApart(from, placesOnTheCard())).toBeGreaterThan(10);
      expect(farthestApart(arriving, placesOnTheCard())).toBeLessThan(1);
    },
  );

  it.each(switches)(
    'goes back from where the card has got to when the writer changes their mind while $what',
    async ({ before, change, back }) => {
      const { stage, writer } = pageWith(aProject(story(beat())));
      await stage.fresh();
      await before(writer);
      await atRest();
      const from = placesOnTheCard();
      await change(writer);
      await partWay();
      holdMoves();
      const partWayThere = placesOnTheCard();
      expect(farthestApart(from, partWayThere)).toBeGreaterThan(1);

      await back(writer);

      expect(holdNewMovesAtTheirStart()).toBeGreaterThan(0);
      expect(farthestApart(partWayThere, placesOnTheCard())).toBeLessThan(1);
      finishMoves();
      await atRest();
      expect(farthestApart(from, placesOnTheCard())).toBeLessThan(1);
    },
  );

  it('leaves no line on a card the writer moves away from while the line eases out', async () => {
    const { stage, writer } = pageWith(aProject(story(beat())));
    await stage.fresh();
    await writer.hidesHelp();
    await writer.clicks('Beat 1');
    await atRest();
    const card = theCard('The story');
    const withoutTheLine = heightOf(card.card.element());
    await writer.clicks('The story');
    await writer.showsHelp();
    await atRest();

    await writer.hidesHelp();
    await partWay();
    holdMoves();
    await writer.clicks('Beat 1');

    await expect.element(card.guidance(theStorysLine)).not.toBeVisible();
    finishMoves();
    await atRest();
    expect(heightOf(card.card.element())).toBe(withoutTheLine);
  });

  describe('under reduced motion', () => {
    afterEach(async () => {
      await commands.emulateReducedMotion('no-preference');
    });

    it.each(switches)('moves nothing on $what', async ({ before, change }) => {
      await commands.emulateReducedMotion('reduce');
      const { stage, writer } = pageWith(aProject(story(beat())));
      await stage.fresh();
      await before(writer);
      await atRest();
      const from = placesOnTheCard();

      await change(writer);

      expect(moving()).toEqual([]);
      expect(farthestApart(from, placesOnTheCard())).toBeGreaterThan(10);
    });
  });

  it('leaves the cursor in the sentence the writer is typing', async () => {
    const { stage, writer } = pageWith(aProject(story()));
    await stage.fresh();
    const sentence = theCard('The story').field(theSentence);
    await writer.types('Maren', { piece: 'The story', facet: theSentence });

    await writer.hidesHelp();

    await expect.element(theCard('The story').guidance(theStorysLine)).not.toBeVisible();
    await expect.element(sentence).toHaveFocus();
  });

  it('gives the card back the height of the line', async () => {
    const { stage, writer } = pageWith(aProject(story()));
    await stage.fresh();
    await settled();
    const { card, guidance } = theCard('The story');
    const withHelp = heightOf(card.element());

    await writer.hidesHelp();

    await expect.element(guidance(theStorysLine)).not.toBeVisible();
    await laidOut();
    await settled();
    expect(heightOf(card.element())).toBeLessThan(withHelp);
  });

  it('holds for the piece the writer moves to and for a beat they add', async () => {
    const { stage, writer } = pageWith(aProject(story(beat())));
    await stage.fresh();
    await writer.hidesHelp();

    await writer.clicks('Beat 1');

    await expect.element(theCard('Beat 1').card).toBeCurrent();
    await expect.element(theCard('Beat 1').guidance(theBeatsLine)).not.toBeVisible();

    await writer.addsUnder('The story', 'beat');

    await expect.element(theCard('Beat 2').card).toBeCurrent();
    await expect.element(theCard('Beat 2').guidance(theBeatsLine)).not.toBeVisible();

    await writer.showsHelp();

    await expect.element(theCard('Beat 2').guidance(theBeatsLine)).toBeVisible();
    await expect.element(theCard('Beat 1').guidance(theBeatsLine)).not.toBeVisible();
  });

  it('still holds when the app opens again', async () => {
    const { stage, writer } = pageWith(aProject(story()));
    await stage.fresh();
    await writer.hidesHelp();

    await stage.reopen();

    await expect.element(theAppActions().showHelp).toBeVisible();
    await expect.element(theCard('The story').card).toBeCurrent();
    await expect.element(theCard('The story').guidance(theStorysLine)).not.toBeVisible();
  });

  it('holds for a project started after it was chosen on Your projects', async () => {
    const { writer } = theAppWithoutAProject();
    await writer.opensANewProject();
    await writer.choosesAFolder();
    await writer.hidesHelp();

    await writer.startsAProjectTitled('The Ferryman');

    await expect.element(theCard('The story').card).toBeCurrent();
    await expect.element(theCard('The story').guidance(theStorysLine)).not.toBeVisible();
  });

  it('holds for a project opened after the writer goes back to Your projects', async () => {
    const { writer } = theAppWithoutAProject();
    await writer.opensANewProject();
    await writer.choosesAFolder();
    await writer.startsAProjectTitled('The Ferryman');
    await writer.goesBackToYourProjects();
    await writer.hidesHelp();

    await writer.opensTheProject('The Ferryman');

    await expect.element(theCard('The story').card).toBeCurrent();
    await expect.element(theCard('The story').guidance(theStorysLine)).not.toBeVisible();
  });
});

describe('the app actions', () => {
  it('runs along the foot of Your projects', async () => {
    const { writer } = theAppWithoutAProject();
    await writer.opensANewProject();
    const { group } = theAppActions();

    await expect.element(group).toBeVisible();
    expect(bottomOf(group.element())).toBe(window.innerHeight);
    expect(rightOf(group.element())).toBe(window.innerWidth);
  });

  it('sits under the graph and beside the panel', async () => {
    const { stage, writer } = pageWith(aProject(story(beat())));
    await stage.fresh();
    await writer.opensBeside('Beat 1');
    await settled();
    const { group } = theAppActions();
    const { panel } = thePanelOn('Beat 1');

    expect(topOf(group.element())).toBe(bottomOf(theGraph().pane.element()));
    expect(bottomOf(group.element())).toBe(window.innerHeight);
    expect(rightOf(group.element())).toBe(leftOf(panel.element()));
    expect(bottomOf(panel.element())).toBe(window.innerHeight);
  });

  it('gives its height to the graph when it is folded, and stays folded when the app opens again', async () => {
    const { stage, writer } = pageWith(aProject(story()));
    await stage.fresh();
    expect(bottomOf(theGraph().pane.element())).toBe(window.innerHeight - 40);

    await writer.foldsTheActions();

    await expect.element(theAppActions().hideHelp).not.toBeVisible();
    expect(bottomOf(theGraph().pane.element())).toBe(window.innerHeight);

    await stage.reopen();

    await expect.element(theAppActions().arrow).toHaveAttribute('aria-expanded', 'false');
    expect(bottomOf(theGraph().pane.element())).toBe(window.innerHeight);
  });

  it('leaves only its arrow when folded, in the bottom left corner, clear of the current card', async () => {
    const { stage, writer } = pageWith(aProject(story()));
    await stage.fresh();

    await writer.foldsTheActions();
    await settled();

    const { arrow, group } = theAppActions();
    await expect.element(arrow).toBeVisible();
    expect(leftOf(group.element())).toBe(0);
    expect(bottomOf(group.element())).toBe(window.innerHeight);
    expect(rightOf(group.element())).toBeLessThanOrEqual(
      leftOf(theCard('The story').card.element()),
    );
  });

  const folds = [
    {
      what: 'folds it away',
      before: () => Promise.resolve(),
      change: (writer: AppWriter) => writer.foldsTheActions(),
      back: (writer: AppWriter) => writer.opensTheActions(),
    },
    {
      what: 'opens it',
      before: (writer: AppWriter) => writer.foldsTheActions(),
      change: (writer: AppWriter) => writer.opensTheActions(),
      back: (writer: AppWriter) => writer.foldsTheActions(),
    },
  ];
  const theRightEdge = (): number => rightOf(theAppActions().group.element());

  const aProjectWithThePanelOpen = async (
    before: (writer: AppWriter) => Promise<void>,
  ): Promise<AppWriter> => {
    const { stage, writer } = pageWith(aProject(story(beat())));
    await stage.fresh();
    await writer.opensBeside('Beat 1');
    await before(writer);
    await settled();
    await laidOut();
    await settled();
    return writer;
  };

  it.each(folds)(
    'eases between the full width and its arrow when the writer $what',
    async ({ before, change }) => {
      const writer = await aProjectWithThePanelOpen(before);
      const from = theRightEdge();

      await change(writer);

      const [width] = moving().filter(
        (move) => move instanceof CSSTransition && move.transitionProperty === 'width',
      );
      const { duration, easing } = width!.effect!.getComputedTiming();
      expect(duration).toBeGreaterThanOrEqual(200);
      expect(duration).toBeLessThanOrEqual(300);
      expect(easesOut(easing)).toBe(true);
      holdNewMovesAtTheirStart();
      expect(Math.abs(theRightEdge() - from)).toBeLessThan(1);
      bringMovesToTheirLastMoment();
      const arriving = theRightEdge();
      finishMoves();
      await settled();
      expect(Math.abs(theRightEdge() - from)).toBeGreaterThan(500);
      expect(Math.abs(theRightEdge() - arriving)).toBeLessThan(1);
    },
  );

  it.each(folds)(
    'goes back from where it has got to when the writer changes their mind as it $what',
    async ({ before, change, back }) => {
      const writer = await aProjectWithThePanelOpen(before);
      const from = theRightEdge();
      await change(writer);
      await partWay();
      holdMoves();
      const partWayThere = theRightEdge();
      expect(Math.abs(partWayThere - from)).toBeGreaterThan(1);

      await back(writer);

      expect(holdNewMovesAtTheirStart()).toBeGreaterThan(0);
      expect(Math.abs(theRightEdge() - partWayThere)).toBeLessThan(1);
      finishMoves();
      await settled();
      expect(theRightEdge()).toBe(from);
    },
  );

  it('covers the foot of the graph until it has opened', async () => {
    const writer = await aProjectWithThePanelOpen((as) => as.foldsTheActions());

    await writer.opensTheActions();
    holdNewMovesAtTheirStart();
    bringMovesToTheirLastMoment();

    expect(bottomOf(theGraph().pane.element())).toBe(window.innerHeight);

    finishMoves();
    await settled();

    expect(bottomOf(theGraph().pane.element())).toBe(window.innerHeight - 40);
  });

  describe('under reduced motion', () => {
    afterEach(async () => {
      await commands.emulateReducedMotion('no-preference');
    });

    it.each(folds)('moves nothing when the writer $what', async ({ before, change }) => {
      await commands.emulateReducedMotion('reduce');
      const writer = await aProjectWithThePanelOpen(before);
      const from = theRightEdge();

      await change(writer);

      expect(moving()).toEqual([]);
      expect(Math.abs(theRightEdge() - from)).toBeGreaterThan(500);
    });
  });
});

describe('reaching the end of a long project list', () => {
  const titles = Array.from(
    { length: 30 },
    (_, at) => `Project ${String(at + 1).padStart(2, '0')}`,
  );

  const stagingThirtyProjects = async () => {
    const { stage, writer } = theAppWithoutAProject();
    await stage.fresh();
    await aFolderHoldingProjects(theProjectsFolderName, titles);
    await writer.choosesAFolder();
    const last = yourProjects().list(theProjectsFolderName).listedTitles.last();
    await expect.element(last).toHaveTextContent('Project 30 Writing › Project 30');
    await expect.element(last).not.toBeInViewport();
    return { writer, last };
  };

  it('reaches the last of 30 projects by scrolling', async () => {
    const { writer, last } = await stagingThirtyProjects();

    await writer.scrollsToTheEnd();

    await expect.element(last).toBeInViewport({ ratio: 1 });
  });

  it('reaches the last of 30 projects by keyboard alone', async () => {
    const { writer, last } = await stagingThirtyProjects();

    await writer.presses('Tab');
    await expect.element(yourProjects().list(theProjectsFolderName).startAProject).toHaveFocus();
    await writer.presses('End');

    await expect.element(last).toBeInViewport({ ratio: 1 });
  });
});

const theStoryFileIn = async (folder: string): Promise<readonly string[]> => {
  const [story] = (await theEntriesIn(await (await theProjectsFolder()).getDirectoryHandle(folder)))
    .flatMap(filesIn)
    .filter(({ name }) => name === 'The story.md');
  return story?.text ?? [];
};

const theSummary = 'A ferryman learns the river took his brother on purpose';

const theFoldersThePickerGives = (): readonly string[] => [theProjectsFolderName];

describe('the folder the app kept', () => {
  it('writes into it again when the app opens again, without the writer typing', async () => {
    const { stage, writer } = theAppWithoutAProject({ handles: aHandleStore() });
    await stage.fresh();
    await writer.choosesAFolder();
    await writer.startsAProjectTitled('The Ferryman');
    await settleTheWriting();
    await writer.types(theSummary, { piece: 'The story', facet: 'One-sentence summary' });

    await stage.reopen();
    await settleTheWriting();

    expect(await theStoryFileIn('The Ferryman')).toContain(theSummary);
  });

  it('writes into the folder it made, not the one named for its title, where that name is taken', async () => {
    const { stage, writer } = theAppWithoutAProject({ handles: aHandleStore() });
    await stage.fresh();
    await (await aChosenFolderAt(theProjectsFolderName)).start('The Ferryman');
    await writer.choosesAFolder();
    await writer.startsAProjectTitled('The Ferryman');
    await settleTheWriting();

    await stage.reopen();
    await writer.types(theSummary, { piece: 'The story', facet: 'One-sentence summary' });
    await settleTheWriting();

    expect(await theStoryFileIn('The Ferryman 2')).toContain(theSummary);
  });

  it('says the folder isn’t connected where the browser would ask again, and writes nothing into it', async () => {
    const { stage, writer } = theAppWithoutAProject(
      { handles: aHandleStore() },
      aPickerGivingAFolderTheBrowserAsksAbout(theFoldersThePickerGives),
    );
    await stage.fresh();
    await writer.choosesAFolder();
    await writer.startsAProjectTitled('The Ferryman');
    await settleTheWriting();

    await stage.reopen();
    await writer.types(theSummary, { piece: 'The story', facet: 'One-sentence summary' });
    await settleTheWriting();

    await expect.element(theCard('The story').card).toBeCurrent();
    await expect
      .element(theFolderConnection().line)
      .toHaveTextContent(
        'The Ferryman’s folder isn’t connected. Your changes are kept in this browser until you reconnect it. Reconnect… Your browser will ask. If it offers to allow this on every visit, choose that so you aren’t asked again.',
      );
    expect(await theStoryFileIn('The Ferryman')).not.toContain(theSummary);
  });

  it('writes what was typed into the folder once the writer reconnects it', async () => {
    const { stage, writer } = theAppWithoutAProject(
      { handles: aHandleStore() },
      aPickerGivingAFolderTheBrowserAsksAbout(theFoldersThePickerGives, 'granted'),
    );
    await stage.fresh();
    await writer.choosesAFolder();
    await writer.startsAProjectTitled('The Ferryman');
    await settleTheWriting();
    await stage.reopen();
    await writer.types(theSummary, { piece: 'The story', facet: 'One-sentence summary' });

    await writer.clicksReconnect();
    await expect.element(theFolderConnection().line).not.toBeInTheDocument();
    await settleTheWriting();

    expect(await theStoryFileIn('The Ferryman')).toContain(theSummary);
  });

  it('says the folder can’t be found where it has gone by the time the writer reconnects', async () => {
    const { stage, writer } = theAppWithoutAProject(
      { handles: aHandleStore() },
      aPickerGivingAFolderTheBrowserAsksAbout(theFoldersThePickerGives, 'granted'),
    );
    await stage.fresh();
    await writer.choosesAFolder();
    await writer.startsAProjectTitled('The Ferryman');
    await settleTheWriting();
    await (await theProjectsFolder()).removeEntry('The Ferryman', { recursive: true });
    await stage.reopen();

    await writer.clicksReconnect();

    await expect
      .element(theMissingFolder().notice)
      .toHaveTextContent(
        'Couldn’t find this project’s folder. Put it back in Writing as “The Ferryman”. Retry',
      );
  });

  it('says how to reconnect where the writer does not allow the folder', async () => {
    const { stage, writer } = theAppWithoutAProject(
      { handles: aHandleStore() },
      aPickerGivingAFolderTheBrowserAsksAbout(theFoldersThePickerGives, 'denied'),
    );
    await stage.fresh();
    await writer.choosesAFolder();
    await writer.startsAProjectTitled('The Ferryman');
    await settleTheWriting();
    await stage.reopen();

    await writer.clicksReconnect();

    await expect
      .element(theFolderConnection().line)
      .toHaveTextContent(
        'Editing The Ferryman’s folder wasn’t allowed, so your changes are kept in this browser. Close the app and open it again to reconnect.',
      );
    await expect.element(theFolderConnection().reconnect).not.toBeInTheDocument();
  });

  it('keeps the line about the folder in the banner', async () => {
    const { stage, writer } = theAppWithoutAProject(
      { handles: aHandleStore() },
      aPickerGivingAFolderTheBrowserAsksAbout(theFoldersThePickerGives),
    );
    await stage.fresh();
    await writer.choosesAFolder();
    await writer.startsAProjectTitled('The Ferryman');
    await settleTheWriting();

    await stage.reopen();
    await expect.element(theFolderConnection().line).toBeInTheDocument();

    expect(theBanner().region.element().contains(theFolderConnection().line.element())).toBe(true);
  });

  it.each([
    ['another title', '---\ntitle: "The Ghost"\nmethod: snowflake-extended\nversion: 2\n---\n'],
    ['another method', '---\ntitle: "The Ferryman"\nmethod: another-method\nversion: 2\n---\n'],
  ])(
    'leaves the folder alone where its project file names %s, and opens the project anyway',
    async (_, projectFile) => {
      const { stage, writer } = theAppWithoutAProject({ handles: aHandleStore() });
      await stage.fresh();
      await writer.choosesAFolder();
      await writer.startsAProjectTitled('The Ferryman');
      await settleTheWriting();
      const project = await (await theProjectsFolder()).getDirectoryHandle('The Ferryman');
      await writingIn(project, 'project.md', projectFile);

      await stage.reopen();
      await writer.types(theSummary, { piece: 'The story', facet: 'One-sentence summary' });
      await settleTheWriting();

      await expect.element(theCard('The story').card).toBeCurrent();
      expect(await theStoryFileIn('The Ferryman')).not.toContain(theSummary);
    },
  );

  it('opens the project from the browser copy where the folder it kept has gone, writing nothing', async () => {
    const { stage, writer } = theAppWithoutAProject({ handles: aHandleStore() });
    await stage.fresh();
    await writer.choosesAFolder();
    await writer.startsAProjectTitled('The Ferryman');
    await settleTheWriting();
    await (await theProjectsFolder()).removeEntry('The Ferryman', { recursive: true });

    await stage.reopen();
    await writer.types(theSummary, { piece: 'The story', facet: 'One-sentence summary' });
    await settleTheWriting();

    await expect.element(theCard('The story').card).toBeCurrent();
    await expect
      .element(theCard('The story').field('One-sentence summary'))
      .toHaveValue(theSummary);
    expect(await theEntriesIn(await theProjectsFolder())).toEqual([]);
  });

  it('opens the project from the browser copy where the folder it kept holds no project file, and writes nothing new into it', async () => {
    const { stage, writer } = theAppWithoutAProject({ handles: aHandleStore() });
    await stage.fresh();
    await writer.choosesAFolder();
    await writer.startsAProjectTitled('The Ferryman');
    await settleTheWriting();
    await (
      await (await theProjectsFolder()).getDirectoryHandle('The Ferryman')
    ).removeEntry('project.md');
    const held = await theEntriesIn(await theProjectsFolder());

    await stage.reopen();
    await writer.types(theSummary, { piece: 'The story', facet: 'One-sentence summary' });
    await settleTheWriting();

    await expect.element(theCard('The story').card).toBeCurrent();
    await expect
      .element(theCard('The story').field('One-sentence summary'))
      .toHaveValue(theSummary);
    expect(await theEntriesIn(await theProjectsFolder())).toEqual(held);
  });
});

describe('going back to Your projects', () => {
  const theFerrymanStarted = async (on: Parameters<typeof theAppWithoutAProject>[0] = {}) => {
    const { stage, writer } = theAppWithoutAProject(on);
    await stage.fresh();
    await writer.choosesAFolder();
    await writer.startsAProjectTitled('The Ferryman');
    return { stage, writer };
  };

  it('leaves nothing of the project on the page', async () => {
    const { writer } = await theFerrymanStarted();
    await writer.addsUnder('the story', 'beat');
    await writer.opensBeside('beat 1');

    await writer.goesBackToYourProjects();

    await expect
      .element(yourProjects().list(theProjectsFolderName).project('The Ferryman'))
      .toBeInTheDocument();
    expect(thePageHolds()).toEqual(['status', 'header', 'main', 'group']);
  });

  it('takes away the line about files the app couldn’t open', async () => {
    const { writer } = await theFerrymanStarted();
    await writer.goesBackToYourProjects();
    const story = await theFolderAt([theProjectsFolderName, 'The Ferryman', 'story']);
    await writingIn(story, 'Another story.md', 'not a piece');
    await writer.opensTheProject('The Ferryman');
    await settleTheWriting();
    await expect.element(theOpenedFromTheFolder().notice).toBeInTheDocument();

    await writer.goesBackToYourProjects();

    await expect.element(theOpenedFromTheFolder().notice).not.toBeInTheDocument();
  });

  it('counts a project opened from the list as settled only once its line is shown', async () => {
    const { writer } = await theFerrymanStarted();
    await writer.goesBackToYourProjects();
    const story = await theFolderAt([theProjectsFolderName, 'The Ferryman', 'story']);
    await writingIn(story, 'Another story.md', 'not a piece');
    const fonts = holdingTheFonts();
    await yourProjectsWriterOn(vitestBrowserDriver()).opensTheProject('The Ferryman');
    await expect.element(theHeading().yourProjects).toBeInTheDocument();

    const settled = settleTheWriting();
    fonts.arrive();
    await settled;

    expect(theOpenedFromTheFolder().notice.elements()).toHaveLength(1);
  });

  const leavingBeforeItIsDrawn = async (stage: Opening): Promise<void> => {
    const fonts = holdingTheFonts();
    const opened = stage.reopen();
    await headingWriterOn(vitestBrowserDriver()).goesBackToYourProjects();
    await expect.element(yourProjects().heading).toHaveTextContent('Your projects');
    fonts.arrive();
    await opened;
  };

  it('leaves nothing of a project left before it was drawn beside the next one started', async () => {
    const { stage, writer } = await theFerrymanStarted();
    await settleTheWriting();
    await leavingBeforeItIsDrawn(stage);

    await writer.startsAProjectTitled('Salt Road');

    expect(thePageHolds()).toEqual(['status', 'header', 'main', 'aside', 'group']);
  });

  it('shows no line about the folder of a project left before it was drawn', async () => {
    const { stage, writer } = theAppWithoutAProject(
      { handles: aHandleStore() },
      aPickerGivingAFolderTheBrowserAsksAbout(() => [theProjectsFolderName]),
    );
    await stage.fresh();
    await writer.choosesAFolder();
    await writer.startsAProjectTitled('The Ferryman');
    await settleTheWriting();

    await leavingBeforeItIsDrawn(stage);

    await expect.element(theFolderConnection().line).not.toBeInTheDocument();
  });

  type Store = ReturnType<typeof inMemory>;

  const theFerrymanKeptWithNoFolder = async (
    over: (store: Store) => Partial<Store> = () => ({}),
  ) => {
    const kept = inMemory();
    await kept.save({ ...aProject(story()), title: 'The Ferryman', folder: 'The Ferryman' });
    await kept.show('The Ferryman');
    const store: Store = { ...kept, ...over(kept) };
    const { stage, writer } = theAppWithoutAProject({ store });
    await stage.fresh();
    return { store, writer };
  };

  it('lists the projects the browser keeps where the app kept no folder', async () => {
    const { writer } = await theFerrymanKeptWithNoFolder();

    await writer.goesBackToYourProjects();

    await expect
      .element(yourProjects().connection.line)
      .toHaveTextContent('No projects folder. Only the projects kept in this browser are listed.');
    await expect.element(theBrowsersProjects().project('The Ferryman')).toBeInTheDocument();
  });

  it('starts a project in a folder chosen beside the browser’s projects, under a name none of them has', async () => {
    const { store, writer } = await theFerrymanKeptWithNoFolder();
    await writer.goesBackToYourProjects();
    await writer.choosesAFolder();

    await writer.startsAProjectTitled('The Ferryman');

    expect(await store.copies()).toEqual([
      { title: 'The Ferryman', name: 'The Ferryman' },
      { title: 'The Ferryman', name: 'The Ferryman 2' },
    ]);
  });

  it('lets the writer try again where the browser’s projects could not be read', async () => {
    let asked = 0;
    const { writer } = await theFerrymanKeptWithNoFolder((kept) => ({
      copies: async () => {
        asked += 1;
        if (asked === 1) throw new Error('the browser could not read its projects');
        return kept.copies();
      },
    }));
    await headingWriterOn(vitestBrowserDriver()).goesBackToYourProjects();
    await expect.poll(() => asked).toBe(1);
    await expect.element(theHeading().path).toBeInTheDocument();

    await writer.goesBackToYourProjects();

    await expect.element(theBrowsersProjects().project('The Ferryman')).toBeInTheDocument();
  });

  it('keeps writing into the project’s folder where going back failed', async () => {
    let listable = true;
    let asked = 0;
    const store: Store = {
      ...inMemory(),
      copies: async () => {
        if (listable) return [];
        asked += 1;
        throw new Error('the browser could not read its projects');
      },
    };
    const { stage, writer } = theAppWithoutAProject(
      { store },
      {
        showDirectoryPicker: async () => {
          const projects = await theProjectsFolder();
          const values = projects.values.bind(projects);
          Object.defineProperty(projects, 'values', {
            value: () => {
              if (listable) return values();
              throw new Error('the folder could not be listed');
            },
          });
          return projects;
        },
      },
    );
    await stage.fresh();
    await writer.choosesAFolder();
    await writer.startsAProjectTitled('The Ferryman');
    await settleTheWriting();
    listable = false;

    await headingWriterOn(vitestBrowserDriver()).goesBackToYourProjects();
    await expect.poll(() => asked).toBe(1);
    await writer.types(theSummary, { piece: 'The story', facet: 'One-sentence summary' });
    await settleTheWriting();

    expect(await theStoryFileIn('The Ferryman')).toContain(theSummary);
  });

  it('keeps writing into the folder of a project opened again, though a file in it cannot be read', async () => {
    const { stage, writer } = theAppWithoutAProject(
      {},
      {
        showDirectoryPicker: async () => {
          const projects = await theProjectsFolder();
          const folderNamed = projects.getDirectoryHandle.bind(projects);
          Object.defineProperty(projects, 'getDirectoryHandle', {
            value: async (name: string, options?: FileSystemGetDirectoryOptions) => {
              const project = await folderNamed(name, options);
              Object.defineProperty(project, 'values', {
                value: () => {
                  throw new Error('a file in the folder could not be read');
                },
              });
              return project;
            },
          });
          return projects;
        },
      },
    );
    await stage.fresh();
    await writer.choosesAFolder();
    await writer.startsAProjectTitled('The Ferryman');
    await writer.goesBackToYourProjects();
    await writer.opensTheProject('The Ferryman');

    await writer.types(theSummary, { piece: 'The story', facet: 'One-sentence summary' });
    await settleTheWriting();

    expect(await theStoryFileIn('The Ferryman')).toContain(theSummary);
  });

  it('starts a project beside one the browser keeps, though its folder was deleted outside the app', async () => {
    const store = inMemory();
    const { writer } = await theFerrymanStarted({ store });
    await writer.goesBackToYourProjects();
    await (await theProjectsFolder()).removeEntry('The Ferryman', { recursive: true });

    await writer.startsAProjectTitled('The Ferryman');

    expect(await store.copies()).toEqual([
      { title: 'The Ferryman', name: 'The Ferryman' },
      { title: 'The Ferryman', name: 'The Ferryman 2' },
    ]);
  });
});

describe('a project another window takes', () => {
  const aProjectsFolderTheBrowserAsksAbout = async () => {
    const projects = await theFolderAt([theProjectsFolderName]);
    Object.defineProperty(projects, 'queryPermission', { value: async () => 'prompt' });
    const handles = aHandleStore();
    await handles.put(projects);
    return handles;
  };

  const aWindowWhoseProjectIsTakenElsewhere = async (handles?: Parameters<typeof pageWith>[3]) => {
    const taken = Promise.withResolvers<void>();
    const base = inMemory();
    let asked = 0;
    const store = {
      ...base,
      claim: async () => {
        asked += 1;
        return { taken: asked === 1 ? taken.promise : new Promise<void>(() => undefined) };
      },
    };
    const project = { ...aProject(story(beat())), title: 'The Ferryman', folder: 'The Ferryman' };
    await store.save(project);
    await store.show('The Ferryman');
    const { stage, writer, sees } = pageWith(project, 1440, store, handles);
    await stage.fresh();
    return { taken, stage, writer, sees, store };
  };

  it('says the project is open in another window, removes the graph, and keeps focus on the notice’s button', async () => {
    const { taken, writer } = await aWindowWhoseProjectIsTakenElsewhere();
    await writer.clicks('Beat 1');
    await expect.element(theCard('Beat 1').card).toBeCurrent();

    taken.resolve();

    await expect
      .element(theBanner().notice('The Ferryman is open in another window.'))
      .toBeVisible();
    await expect.element(theOpenElsewhere().useItHere).toHaveFocus();
    await expect.element(theHeading().path).not.toBeInTheDocument();
    await expect.element(theHeading().heading).toHaveTextContent('The Ferryman');

    await writer.presses('ArrowRight');

    await expect.element(theOpenElsewhere().useItHere).toHaveFocus();
    await expect.element(theCard('Beat 1').card).not.toBeInTheDocument();
  });

  it('takes away the line about the folder', async () => {
    const { taken } = await aWindowWhoseProjectIsTakenElsewhere(
      await aProjectsFolderTheBrowserAsksAbout(),
    );
    await expect.element(theFolderConnection().line).toBeInTheDocument();

    taken.resolve();

    await expect.element(theOpenElsewhere().notice).toBeVisible();
    await expect.element(theFolderConnection().line).not.toBeInTheDocument();
  });

  it('leaves out a line about the folder that arrives after the take', async () => {
    const taken = Promise.withResolvers<void>();
    const base = inMemory();
    const store = {
      ...base,
      claim: async () => ({ taken: taken.promise }),
      copyOf: async (folder: string) => {
        taken.resolve();
        return await base.copyOf(folder);
      },
    };
    const handles = await aProjectsFolderTheBrowserAsksAbout();
    const project = { ...aProject(story(beat())), title: 'The Ferryman', folder: 'The Ferryman' };
    await store.save(project);
    await store.show('The Ferryman');

    await pageWith(project, 1440, store, handles).stage.fresh();

    await expect.element(theOpenElsewhere().notice).toBeVisible();
    await expect.element(theFolderConnection().line).not.toBeInTheDocument();
  });

  it('takes the writer to Your projects from the message', async () => {
    const { taken, writer } = await aWindowWhoseProjectIsTakenElsewhere();
    taken.resolve();
    await expect.element(theOpenElsewhere().notice).toBeVisible();

    await writer.goesBackToYourProjects();

    await expect.element(theBrowsersProjects().screen).toBeInTheDocument();
  });

  it('clears the message on Your projects, and doesn’t show it again when another project opens', async () => {
    const { taken, writer, store } = await aWindowWhoseProjectIsTakenElsewhere();
    await store.save({ ...aProject(story(beat())), title: 'Salt Road', folder: 'Salt Road' });
    taken.resolve();
    await expect.element(theOpenElsewhere().notice).toBeVisible();

    await writer.goesBackToYourProjects();

    await expect.element(theBrowsersProjects().screen).toBeInTheDocument();
    await expect.element(theOpenElsewhere().notice).not.toBeInTheDocument();

    await writer.opensTheProject('Salt Road');

    await expect.element(theHeading().heading).toHaveTextContent('Salt Road');
    await expect.element(theOpenElsewhere().notice).not.toBeInTheDocument();
  });

  it('puts the cursor in the project when the writer uses it here', async () => {
    const { taken, writer } = await aWindowWhoseProjectIsTakenElsewhere();
    taken.resolve();
    await expect.element(theOpenElsewhere().notice).toBeVisible();

    await writer.usesItHere();

    await expect.element(theCard('The story').field('One-sentence summary')).toHaveFocus();
  });

  it('leaves out the missing-folder message when the writer uses the project here after the folder is back', async () => {
    const taken = Promise.withResolvers<void>();
    const base = inMemory();
    let asked = 0;
    const store = {
      ...base,
      claim: async () => {
        asked += 1;
        return { taken: asked === 1 ? taken.promise : new Promise<void>(() => undefined) };
      },
    };
    const projects = await theFolderAt([theProjectsFolderName]);
    Object.defineProperty(projects, 'queryPermission', { value: async () => 'granted' });
    const handles = aHandleStore();
    await handles.put(projects);
    const project = { ...aProject(story(beat())), title: 'The Ferryman', folder: 'The Ferryman' };
    await store.save(project);
    await store.show('The Ferryman');

    const { stage, writer } = pageWith(project, 1440, store, handles);
    await stage.fresh();
    await expect.element(theMissingFolder().notice).toBeVisible();

    taken.resolve();
    await expect.element(theOpenElsewhere().notice).toBeVisible();

    await aFolderHoldingProjects(theProjectsFolderName, ['The Ferryman']);
    await writer.usesItHere();

    await expect.element(theOpenElsewhere().notice).not.toBeInTheDocument();
    await expect.element(theMissingFolder().notice).not.toBeInTheDocument();
  });

  it('keeps the folder line out while the project comes back after the writer uses it here', async () => {
    const taken = Promise.withResolvers<void>();
    const base = inMemory();
    let asked = 0;
    let holdingTheOpen = false;
    const theOpenThatWaits = new Promise<undefined>(() => undefined);
    const store = {
      ...base,
      claim: async () => {
        asked += 1;
        return { taken: asked === 1 ? taken.promise : new Promise<void>(() => undefined) };
      },
      copyOf: async (folder: string) => {
        taken.resolve();
        return await base.copyOf(folder);
      },
      load: async () => (holdingTheOpen ? await theOpenThatWaits : await base.load()),
    };
    const handles = await aProjectsFolderTheBrowserAsksAbout();
    const project = { ...aProject(story(beat())), title: 'The Ferryman', folder: 'The Ferryman' };
    await store.save(project);
    await store.show('The Ferryman');

    const { stage, writer } = pageWith(project, 1440, store, handles);
    await stage.fresh();
    await expect.element(theOpenElsewhere().notice).toBeVisible();

    holdingTheOpen = true;
    await writer.usesItHere();

    await expect.element(theOpenElsewhere().notice).not.toBeInTheDocument();
    await expect.element(theFolderConnection().line).not.toBeInTheDocument();
  });

  it('changes nothing when the window has already left the project for Your projects', async () => {
    const { taken, writer } = await aWindowWhoseProjectIsTakenElsewhere();
    await writer.goesBackToYourProjects();
    await expect.element(theBrowsersProjects().screen).toBeInTheDocument();

    taken.resolve();

    await expect.element(theBrowsersProjects().screen).toBeInTheDocument();
    await expect.element(theOpenElsewhere().notice).not.toBeInTheDocument();
  });

  it('changes nothing when the window has opened another project since', async () => {
    const { taken, writer, store } = await aWindowWhoseProjectIsTakenElsewhere();
    await store.save({ ...aProject(story(beat())), title: 'Salt Road', folder: 'Salt Road' });
    await writer.goesBackToYourProjects();
    await writer.opensTheProject('Salt Road');
    await expect.element(theHeading().heading).toHaveTextContent('Salt Road');

    taken.resolve();

    await expect.element(theHeading().heading).toHaveTextContent('Salt Road');
    await expect.element(theOpenElsewhere().notice).not.toBeInTheDocument();
  });
});

const files = import.meta.glob<string>('/src/ui/scenarios/*.approved.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

playScenarioFiles(
  files,
  () => vitestBrowserDriver(undefined, 'page'),
  appScenarioSteps,
  settleTheWriting,
);
