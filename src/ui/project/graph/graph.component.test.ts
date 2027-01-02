import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { commands } from 'vite-plus/test/browser';
import { printing } from '../../../test-helpers/drivers/aria-tree';
import { settled } from '../../../test-helpers/drivers/driver';
import { easesOut, stepInto } from '../test-helpers/frames';
import {
  boxes,
  centreOf,
  expectRingDrawn,
  fromTheLeft,
  inMain,
  labelsDrawn,
  middleOf,
  movesOfLabels,
  offScreenFocus,
  pointOn,
  showsAllItsText,
  textFromTheLeft,
} from './test-helpers/measures';
import { movedBy } from './test-helpers/frames';
import { laidOut } from '../../../test-helpers/staging/graph-page';
import { frameNow, recorded, startedTransitions } from './test-helpers/staging';
import { playScenarioFiles } from '../test-helpers/scenario-entry';
import { aProject, beat, scene, story } from '../../../test-helpers/seed/seed';
import { setStyleOn } from '../../../test-helpers/staging/staging';
import { vitestBrowserDriver } from '../../test-helpers/vitest-browser.driver';
import { nameOf } from './card/card.page-object';
import { type Writer } from './graph.dsl';
import { graphScenarioSteps, graphWith } from './graph.harness';
import { line } from './layout';
import {
  altKeySeenFor,
  buttonsFocused,
  everyCard,
  everyLabel,
  holdsTheFocus,
  scrollingThroughout,
  theBodyHolds,
  theGraph,
} from './graph.page-object';
import {
  bottomOf,
  caretOf,
  heightOf,
  leftOf,
  rightOf,
  selectedIn,
  selectedOnThePage,
  topOf,
  widthOf,
} from '../test-helpers/measures';
import {
  bringMovesToTheirLastMoment,
  finishMoves,
  holdMoves,
  holdNewMovesAtTheirStart,
  moving,
  partWay,
} from '../../test-helpers/staging';
import { aScrollbarThatTakesRoom, narrowThePane, theViewport } from '../test-helpers/staging';

const graph = theGraph();

const currentName = (): string => nameOf(graph.on('current').card.element());

const aSentence = "A widow hunts the man who sank her husband's ship";

describe('the graph page', () => {
  it("draws a card's sentence in the muted colour", async () => {
    const { stage, writer } = graphWith(aProject(story(beat())));
    await stage.fresh();

    await writer.types(aSentence, { piece: 'Beat 1', facet: 'One-sentence summary' });
    await writer.clicks('The story');
    const card = graph.card('card', 'Beat 1');

    expect(getComputedStyle(card.shown(aSentence).element()).color).toBe(
      getComputedStyle(card.label.element()).color,
    );
  });

  it('draws on a page holding only its main', async () => {
    const { stage } = graphWith(aProject(story()));
    await stage.fresh();

    expect(theBodyHolds()).toEqual(['main']);
  });
});

describe('the graph around the current piece', () => {
  it.each([1440, 1100])(
    "draws the current piece's card 560 px wide, starting on the left line, at %i px",
    async (width) => {
      const { stage } = graphWith(aProject(story()), width);
      await stage.fresh();

      expect(widthOf(graph.on('current').card.element())).toBe(560);
      expect(fromTheLeft(graph.on('current').card.element())).toBe(line);
    },
  );

  it("shows the whole sentence on the current piece's card, and fits its height to what it holds", async () => {
    const { stage, writer } = graphWith(aProject(story(beat())));
    await stage.fresh();
    await writer.types(
      'A widowed lighthouse keeper trades her last winter of fuel for a stranger\u2019s chart, then finds the chart leads back to the harbour where her husband\u2019s boat went down.',
      { piece: 'The story', facet: 'One-sentence summary' },
    );
    await laidOut();

    const field = graph.on('current').sentence.element();
    expect(showsAllItsText(field)).toBe(true);
    expect(heightOf(graph.on('current').card.element())).toBeGreaterThan(
      heightOf(graph.card('card', 'Beat 1').card.element()),
    );
  });

  it('puts the pieces hidden under a hidden story where the story is', async () => {
    const { stage, writer } = graphWith(aProject(story(beat(), beat(scene()))));
    await stage.fresh();
    await writer.clicks('Beat 2');
    await writer.clicks('Scene 1');
    await settled();

    const storyCard = graph.card('hidden', 'The story').card.element();
    const beatCard = graph.card('hidden', 'Beat 1').card.element();
    expect([leftOf(beatCard), topOf(beatCard)]).toEqual([leftOf(storyCard), topOf(storyCard)]);
  });

  it('draws a piece hidden under a sibling at the sibling’s width', async () => {
    const { stage, writer } = graphWith(aProject(story(beat(), beat(scene()))));
    await stage.fresh();
    await writer.clicks('Beat 1');
    await settled();

    expect(widthOf(graph.card('hidden', 'Scene 1').card.element())).toBe(
      widthOf(graph.card('sibling', 'Beat 2').card.element()),
    );
  });

  it('draws a story card, a beat card and a scene card the same width', async () => {
    const { stage, writer } = graphWith(aProject(story(beat(scene()))));
    await stage.fresh();
    await writer.clicks('Beat 1');
    await settled();

    expect(widthOf(graph.card('card', 'The story').card.element())).toBe(240);
    expect(widthOf(graph.card('card', 'Scene 1').card.element())).toBe(240);

    await writer.clicks('Scene 1');
    await settled();

    expect(widthOf(graph.card('card', 'Beat 1').card.element())).toBe(240);
  });

  it('takes every card’s width from the token on main, so redefining it changes them', async () => {
    const { stage, writer } = graphWith(aProject(story(beat(scene(), scene()))));
    await stage.fresh();

    setStyleOn(graph.pane, '--card-width-short-facet', '20rem');
    await writer.clicks('Beat 1');
    await settled();

    expect(widthOf(graph.card('card', 'The story').card.element())).toBe(320);
    expect(widthOf(graph.card('card', 'Scene 1').card.element())).toBe(320);
    expect(widthOf(graph.card('card', 'Scene 2').card.element())).toBe(320);
  });

  it('keeps a piece off the graph out of the tree and out of the tab order', async () => {
    const { stage, sees, writer } = graphWith(
      aProject(story(beat(...Array.from({ length: 8 }, () => scene())))),
    );
    await stage.fresh();
    await writer.clicks('The story');

    expect(graph.look('hidden').elements()).toHaveLength(8);
    expect(printing(await sees.tree()).join('\n')).not.toContain('Scene');

    for (let at = 0; at < 12; at += 1) {
      await writer.presses('Tab');
      expect(holdsTheFocus(graph.look('hidden'))).toBe(false);
    }
  });

  it("marks each piece's depth in its heading, and the current piece with aria-current", async () => {
    const { stage, writer } = graphWith(aProject(story(beat(), beat(scene()))));
    await stage.fresh();
    await writer.clicks('Beat 2');

    await expect
      .element(graph.card('card', 'The story').headingAt(2))
      .toHaveTextContent('The story');
    await expect.element(graph.card('sibling', 'Beat 1').headingAt(3)).toHaveTextContent('Beat 1');
    await expect.element(graph.card('current', 'Beat 2').headingAt(3)).toHaveTextContent('Beat 2');
    await expect.element(graph.card('card', 'Scene 1').headingAt(4)).toHaveTextContent('Scene 1');

    await expect.element(graph.on('current').card).toBeCurrent();
    await expect.element(graph.on('current').card).toHaveAccessibleName('Beat 2');
  });

  it("keeps the current piece's card whole and on the left line when main narrows, with no move", async () => {
    const { stage } = graphWith(aProject(story(beat(), beat(), beat())));
    await stage.fresh();

    for (const width of [720, 320]) {
      narrowThePane(width);
      await laidOut();

      const box = graph.on('current').card.element();
      const bounds = graph.pane.element();
      expect(leftOf(box)).toBeGreaterThanOrEqual(leftOf(bounds));
      expect(rightOf(box)).toBeLessThanOrEqual(rightOf(bounds));
      expect(fromTheLeft(box)).toBe(line);
    }
  });

  it("keeps the children under the current piece's card as its sentence grows while the writer types", async () => {
    const { stage, writer } = graphWith(aProject(story(beat(), beat(), beat(), beat(), beat())));
    await stage.fresh();
    const sentence =
      'She rows out before first light with the chart weighted under a stone, and finds a buoy ringing a bell nobody hung there, its rope still wet from a hand that had no business tying it.';

    await writer.types(sentence, { piece: 'The story', facet: 'One-sentence summary' });
    await laidOut();

    const children = graph.look('card').elements();
    expect(children).toHaveLength(5);
    const rowTop = Math.min(...children.map((card) => topOf(card)));
    expect(rowTop).toBeGreaterThanOrEqual(bottomOf(graph.on('current').card.element()));
  });

  it("fits the line that says what the current piece's sentence asks for between the rows, and moves it with the current piece", async () => {
    const storyLine = 'Your whole story in one line, under about 25 words.';
    const beatLine = 'What changes in this part of the story, in one sentence.';
    const { stage, writer } = graphWith(aProject(story(beat(scene()))));
    await stage.fresh();

    const theStory = graph.card('current', 'The story');
    await expect.element(theStory.guidance(storyLine)).toBeVisible();
    expect(topOf(theStory.sentence.element())).toBeGreaterThanOrEqual(
      bottomOf(theStory.guidance(storyLine).element()),
    );
    expect(topOf(graph.card('card', 'Beat 1').card.element())).toBeGreaterThanOrEqual(
      bottomOf(theStory.card.element()),
    );

    await writer.clicks('Beat 1');
    await settled();

    const theBeat = graph.card('current', 'Beat 1');
    const theParent = graph.card('card', 'The story');
    await expect.element(theBeat.guidance(beatLine)).toBeVisible();
    await expect.element(theBeat.sentence).toHaveAccessibleDescription(beatLine);
    await expect.element(theParent.guidance(storyLine)).not.toBeVisible();
    await expect.element(theParent.sentence).not.toHaveAttribute('aria-describedby');
    expect(topOf(theBeat.card.element())).toBeGreaterThanOrEqual(
      bottomOf(theParent.card.element()),
    );
    expect(topOf(graph.card('card', 'Scene 1').card.element())).toBeGreaterThanOrEqual(
      bottomOf(theBeat.card.element()),
    );
  });

  it.each([1440, 1100])(
    "centres the current piece's row on the window, with the parent inside it, at %i px",
    async (width) => {
      const { stage, writer } = graphWith(aProject(story(beat())), width);
      await stage.fresh();
      await writer.clicks('Beat 1');
      await settled();

      const bounds = graph.pane.element();
      expect(middleOf(graph.on('current').card.element())).toBeCloseTo(window.innerHeight / 2, 0);

      const parent = graph.card('card', 'The story').card.element();
      expect(topOf(parent)).toBeGreaterThanOrEqual(topOf(bounds));
      expect(bottomOf(parent)).toBeLessThanOrEqual(bottomOf(bounds));
    },
  );

  it("stops the current piece's row below the top of main when the window is too short to centre it", async () => {
    const { stage, writer } = graphWith(aProject(story(beat())), 400);
    await stage.fresh();
    await theViewport(400, 500);
    await writer.clicks('Beat 1');
    await settled();

    const main = graph.pane.element();
    const parent = graph.card('card', 'The story').card.element();

    expect(topOf(parent)).toBeGreaterThanOrEqual(topOf(main));
  });

  it('shows a card’s sentence small and in the interface font', async () => {
    const { stage, writer } = graphWith(aProject(story(beat())));
    await stage.fresh();
    await writer.types(aSentence, { piece: 'The story', facet: 'One-sentence summary' });
    await writer.clicks('Beat 1');

    const card = graph.card('card', 'The story');
    const sentence = getComputedStyle(card.shown(aSentence).element());
    const name = getComputedStyle(card.heading.element());
    const typed = getComputedStyle(graph.on('current').sentence.element());

    expect(Number.parseFloat(sentence.fontSize)).toBeLessThan(Number.parseFloat(typed.fontSize));
    expect(sentence.fontFamily).toBe(name.fontFamily);
  });

  it('draws a sibling as a card as wide as the parent’s and the children’s', async () => {
    const { stage, writer } = graphWith(aProject(story(beat(), beat())));
    await stage.fresh();
    await writer.clicks('Beat 2');
    await settled();

    expect(widthOf(graph.card('sibling', 'Beat 1').card.element())).toBe(240);
  });

  it("keeps the add button inside the current piece's card", async () => {
    const { stage, writer } = graphWith(aProject(story(beat())));
    await stage.fresh();
    await writer.clicks('Beat 1');
    await settled();

    const body = graph.on('current').facet.element();
    const button = graph.on('current').actions.addAScene;

    expect(topOf(button.element())).toBeGreaterThanOrEqual(topOf(body));
    expect(bottomOf(button.element())).toBeLessThanOrEqual(bottomOf(body));
  });

  const aroundTheSecondBeat = () =>
    graphWith(aProject(story(beat(), beat(scene(), scene()), beat())));

  it("draws the current piece's siblings beside it, on its row", async () => {
    const { stage, writer } = aroundTheSecondBeat();
    await stage.fresh();
    await writer.clicks('Beat 2');
    await settled();

    const current = graph.on('current').card.element();
    const before = graph.card('sibling', 'Beat 1').card.element();
    const after = graph.card('sibling', 'Beat 3').card.element();

    expect(topOf(before)).toBeCloseTo(topOf(current), 0);
    expect(topOf(after)).toBeCloseTo(topOf(current), 0);
    expect(rightOf(before)).toBeLessThanOrEqual(leftOf(current));
    expect(leftOf(after)).toBeGreaterThanOrEqual(rightOf(current));
  });

  it('starts the parent, the current piece and its first child on one left line', async () => {
    const { stage, writer } = aroundTheSecondBeat();
    await stage.fresh();
    await writer.clicks('Beat 2');
    await settled();

    expect([
      fromTheLeft(graph.card('card', 'The story').card.element()),
      fromTheLeft(graph.on('current').card.element()),
      fromTheLeft(graph.card('card', 'Scene 1').card.element()),
    ]).toEqual([line, line, line]);
  });

  it("draws the current piece's parent above its row", async () => {
    const { stage, writer } = aroundTheSecondBeat();
    await stage.fresh();
    await writer.clicks('Beat 2');
    await settled();

    const parent = graph.card('card', 'The story').card.element();
    const current = graph.on('current').card.element();

    expect(bottomOf(parent)).toBeLessThanOrEqual(topOf(current));
  });

  it("draws the current piece's children in one row, left to right in document order", async () => {
    const { stage, writer } = aroundTheSecondBeat();
    await stage.fresh();
    await writer.clicks('Beat 2');
    await settled();

    const current = graph.on('current').card.element();
    const children = graph
      .look('card')
      .elements()
      .filter((card) => nameOf(card).startsWith('Scene'));

    expect(children.map(nameOf)).toEqual(['Scene 1', 'Scene 2']);
    expect(topOf(children[0]!)).toBeGreaterThanOrEqual(bottomOf(current));
    expect(topOf(children[1]!)).toBeCloseTo(topOf(children[0]!), 0);
    expect(leftOf(children[1]!)).toBeGreaterThan(leftOf(children[0]!));
  });
});

describe('the rows of the graph', () => {
  it('brings a scene off screen into view when it takes the focus', async () => {
    const { stage, writer } = graphWith(
      aProject(story(beat(), beat(...Array.from({ length: 8 }, () => scene())))),
      1100,
    );
    await stage.fresh();
    await writer.clicks('Beat 2');
    await settled();

    expect(inMain(graph.card('card', 'Scene 8').card)).toBe(false);
    const scene7 = centreOf(graph.card('card', 'Scene 7').card);
    const scene8 = centreOf(graph.card('card', 'Scene 8').card);
    const current = centreOf(graph.on('current').card);
    const sibling = centreOf(graph.card('sibling', 'Beat 1').card);
    const storyCentre = centreOf(graph.card('card', 'The story').card);

    await writer.putsTheFocusOnNameButtonOf('Scene 8');
    await settled();

    await expect.element(graph.card('card', 'Scene 8').nameButton).toHaveFocus();
    await expect.element(graph.card('current', 'Beat 2').card).toBeCurrent();
    expect(inMain(graph.card('card', 'Scene 8').card)).toBe(true);
    expect(centreOf(graph.on('current').card)).toBeCloseTo(current, 0);
    expect(centreOf(graph.card('sibling', 'Beat 1').card)).toBeCloseTo(sibling, 0);
    expect(centreOf(graph.card('card', 'The story').card)).toBeCloseTo(storyCentre, 0);
    expect(centreOf(graph.card('card', 'Scene 7').card)).toBeCloseTo(
      scene7 + (centreOf(graph.card('card', 'Scene 8').card) - scene8),
      0,
    );
  });

  it('lands on the first piece of a row with Tab, whatever the cursor was last on in it', async () => {
    const { stage, writer } = graphWith(
      aProject(story(beat(...Array.from({ length: 8 }, () => scene())))),
    );
    await stage.fresh();
    await writer.clicks('Beat 1');
    await settled();

    await writer.putsTheFocusOnNameButtonOf('Scene 5');
    await expect.element(graph.card('card', 'Scene 5').nameButton).toHaveFocus();
    await expect.element(graph.card('current', 'Beat 1').card).toBeCurrent();

    await writer.putsTheFocusOnTheCardOf('Beat 1');
    await writer.presses('Tab');
    await expect.element(graph.card('card', 'Scene 1').nameButton).toHaveFocus();
    await expect.element(graph.card('current', 'Beat 1').card).toBeCurrent();
  });

  it('gives a row back its place when the cursor leaves it', async () => {
    const { stage, writer } = graphWith(
      aProject(story(beat(...Array.from({ length: 8 }, () => scene())))),
      1100,
    );
    await stage.fresh();
    await writer.clicks('Beat 1');
    await settled();
    const atRest = centreOf(graph.card('card', 'Scene 8').card);

    await writer.putsTheFocusOnNameButtonOf('Scene 8');
    await settled();
    expect(inMain(graph.card('card', 'Scene 8').card)).toBe(true);
    expect(centreOf(graph.card('card', 'Scene 8').card)).not.toBeCloseTo(atRest, 0);

    await writer.clicksAwayFromTheGraph();
    await laidOut();
    await settled();

    expect(holdsTheFocus(graph.pane)).toBe(false);
    expect(centreOf(graph.card('card', 'Scene 8').card)).toBeCloseTo(atRest, 0);
  });

  it('never puts the cursor on a piece outside main, with eight scenes under the current piece at 1100 px', async () => {
    const { stage, writer } = graphWith(
      aProject(story(beat(...Array.from({ length: 8 }, () => scene())))),
      1100,
    );
    await stage.fresh();
    await writer.clicks('Beat 1');
    await settled();

    expect(inMain(graph.card('card', 'Scene 8').card)).toBe(false);

    const offScreen: string[] = [];
    const check = async (): Promise<void> => {
      await settled();
      offScreen.push(...offScreenFocus());
    };
    const reached = new Set<string>();
    const step = async (key: string): Promise<void> => {
      await writer.presses(key);
      await check();
      reached.add(currentName());
    };

    await check();
    await writer.presses('Tab');
    await check();
    await expect.element(graph.card('card', 'Scene 1').nameButton).toHaveFocus();

    for (let at = 0; at < 9; at += 1) await step('ArrowRight');
    for (let at = 0; at < 9; at += 1) await step('ArrowLeft');
    await step('ArrowUp');
    await step('ArrowDown');

    await writer.presses('Shift+Tab');
    await check();
    await writer.presses('Shift+Tab');
    await check();

    expect(offScreen).toEqual([]);
    expect([...reached].sort()).toEqual([
      'Beat 1',
      'Scene 1',
      'Scene 2',
      'Scene 3',
      'Scene 4',
      'Scene 5',
      'Scene 6',
      'Scene 7',
      'Scene 8',
    ]);
  });

  it('never puts the cursor on a piece outside main, in a fresh graph at 770 px', async () => {
    const { stage, writer } = graphWith(
      aProject(story(beat(), beat(), beat(), beat(), beat())),
      770,
    );
    await stage.fresh();
    await settled();

    expect(inMain(graph.card('card', 'Beat 5').card)).toBe(false);

    const offScreen: string[] = [];
    const check = async (): Promise<void> => {
      await settled();
      offScreen.push(...offScreenFocus());
    };
    const reached = new Set<string>();

    await check();
    await writer.putsTheFocusOnTheCardOf('The story');
    await writer.presses('Tab');
    await check();
    await expect.element(graph.card('card', 'Beat 1').nameButton).toHaveFocus();
    await expect.element(graph.card('current', 'The story').card).toBeCurrent();
    expect(inMain(graph.card('card', 'Beat 1').card)).toBe(true);

    for (let at = 0; at < 6; at += 1) {
      await writer.presses('ArrowRight');
      await check();
      reached.add(currentName());
    }
    for (let at = 0; at < 6; at += 1) {
      await writer.presses('ArrowLeft');
      await check();
      reached.add(currentName());
    }

    for (const key of ['ArrowUp', 'ArrowDown', 'Enter', 'Tab']) {
      await writer.presses(key);
      await check();
    }

    expect(offScreen).toEqual([]);
    expect([...reached].sort()).toEqual(['Beat 1', 'Beat 2', 'Beat 3', 'Beat 4', 'Beat 5']);
  });

  it('goes one stop per row with Tab, then out of the graph, and back with Shift+Tab', async () => {
    const { stage, writer } = graphWith(aProject(story(beat(scene(), scene()))));
    await stage.fresh();
    await writer.clicks('Beat 1');
    await expect.element(graph.on('current').card).toHaveFocus();

    await writer.presses('Tab');
    await expect.element(graph.card('card', 'Scene 1').nameButton).toHaveFocus();

    await writer.presses('Tab');
    expect(holdsTheFocus(graph.pane)).toBe(false);

    await writer.presses('Shift+Tab');
    await expect.element(graph.card('card', 'Scene 1').nameButton).toHaveFocus();

    await writer.presses('Shift+Tab');
    await expect.element(graph.on('current').card).toHaveFocus();

    await writer.presses('Shift+Tab');
    await expect.element(graph.card('card', 'The story').nameButton).toHaveFocus();

    await writer.presses('Shift+Tab');
    expect(holdsTheFocus(graph.pane)).toBe(false);
  });

  it('makes the next and previous piece in a row the current piece with ← →', async () => {
    const { stage, writer } = graphWith(aProject(story(beat(scene(), scene()))));
    await stage.fresh();
    await writer.clicks('Beat 1');

    await writer.presses('Tab');
    await expect.element(graph.card('card', 'Scene 1').nameButton).toHaveFocus();
    await expect.element(graph.card('current', 'Beat 1').card).toBeCurrent();

    await writer.presses('ArrowRight');
    await expect.element(graph.card('current', 'Scene 2').card).toBeCurrent();
    await expect.element(graph.on('current').card).toHaveFocus();

    await writer.presses('ArrowLeft');
    await expect.element(graph.card('current', 'Scene 1').card).toBeCurrent();
    await expect.element(graph.on('current').card).toHaveFocus();

    await writer.presses('ArrowRight');
    await expect.element(graph.card('current', 'Scene 2').card).toBeCurrent();

    await writer.presses('ArrowUp');
    await expect.element(graph.card('current', 'Beat 1').card).toBeCurrent();
    await expect.element(graph.on('current').card).toHaveFocus();
  });

  it("leaves the cursor on a row's stop when Esc is pressed there", async () => {
    const { stage, writer } = graphWith(aProject(story(beat(), beat())));
    await stage.fresh();
    await writer.clicks('Beat 2');
    await writer.putsTheFocusOnNameButtonOf('Beat 1');

    await writer.presses('Escape');

    await expect.element(graph.card('sibling', 'Beat 1').nameButton).toHaveFocus();
  });

  it("takes the current piece's card's field and its add button out of reach once Esc returns to it", async () => {
    const { stage, writer } = graphWith(aProject(story(beat())));
    await stage.fresh();
    await writer.clicks('Beat 1');

    await writer.presses('Enter');
    const field = graph.on('current').sentence;
    await expect.element(field).toHaveFocus();

    await writer.presses('Escape');

    await expect.element(graph.on('current').card).toHaveFocus();
    await expect.element(field).toHaveAttribute('tabindex', '-1');
    await expect.element(graph.on('current').actions.addAScene).toHaveAttribute('tabindex', '-1');
  });

  it('gives a row back its stop once a piece of it is on screen again', async () => {
    const { stage, writer } = graphWith(
      aProject(story(beat(...Array.from({ length: 8 }, () => scene())))),
      1100,
    );
    await stage.fresh();
    await writer.clicks('Beat 1');

    narrowThePane(100);
    await laidOut();
    await settled();

    await writer.presses('Tab');
    expect(holdsTheFocus(graph.pane)).toBe(false);

    await writer.putsTheFocusOnTheCardOf('Beat 1');
    narrowThePane(1440);
    await laidOut();
    await settled();

    await writer.presses('Tab');
    await expect.element(graph.card('card', 'Scene 1').nameButton).toHaveFocus();
  });
});

describe('the labels of the rows', () => {
  const twoBeats = story(beat(), beat(scene(), scene()));
  const cardNamed = (name: string): Element => everyCard().find((card) => nameOf(card) === name)!;

  it.each([
    { what: 'alone', story: story(), rows: [['Story overview', 'The story']] },
    {
      what: 'current, with beats under it',
      story: twoBeats,
      rows: [
        ['Story overview', 'The story'],
        ['Beats', 'Beat 1'],
      ],
    },
    {
      what: 'a beat, with beats beside it and scenes under it',
      story: twoBeats,
      visits: ['Beat 2'],
      rows: [
        ['Story overview', 'The story'],
        ['Beats', 'Beat 2'],
        ['Scenes under Beat 2', 'Scene 1'],
      ],
    },
    {
      what: 'a scene, with its beat above it',
      story: twoBeats,
      visits: ['Beat 2', 'Scene 1'],
      rows: [
        ['Beats', 'Beat 2'],
        ['Scenes under Beat 2', 'Scene 1'],
      ],
    },
  ])(
    'labels the rows around $what, each above its own row',
    async ({ story: seeded, visits, rows }) => {
      const { stage, writer } = graphWith(aProject(seeded));
      await stage.fresh();
      for (const piece of visits ?? []) {
        await writer.clicks(piece);
        await settled();
      }

      const drawn = rows.map(([words]) => graph.label(words!).element());
      for (const label of drawn) await expect.element(label).toBeVisible();
      expect(everyLabel().map((label) => label.textContent)).toEqual(rows.map(([words]) => words));

      const tops = drawn.map(topOf);
      expect(tops).toEqual([...tops].sort((one, other) => one - other));
      for (const at of rows.keys()) {
        expect(bottomOf(drawn[at]!)).toBeLessThanOrEqual(topOf(cardNamed(rows[at]![1]!)));
      }
    },
  );

  it('shows the row’s label when the first scene is added, and drops it for a beat with no scenes', async () => {
    const { stage, writer } = graphWith(aProject(story(beat(), beat())));
    await stage.fresh();
    await writer.clicks('Beat 1');

    await writer.addsUnder('Beat 1', 'scene');
    await writer.presses('Escape');
    await settled();
    await expect.element(graph.label('Scenes under Beat 1')).toBeVisible();

    await writer.presses('ArrowUp');
    await writer.presses('ArrowRight');
    await expect.element(graph.card('current', 'Beat 2').card).toBeCurrent();
    await settled();
    expect(graph.label('Scenes under Beat 1').elements()).toEqual([]);
  });

  it('starts a label on the left line and runs it to main’s right edge, still while its row is scrolled', async () => {
    const { stage, writer } = graphWith(
      aProject(story(...Array.from({ length: 5 }, () => beat()))),
    );
    await stage.fresh();
    await writer.clicks('Beat 3');
    await settled();
    const label = graph.label('Beats').element();

    expect(fromTheLeft(label)).toBeCloseTo(line, 0);
    expect(textFromTheLeft(label)).toBeCloseTo(line, 0);
    expect(rightOf(label)).toBeCloseTo(rightOf(graph.pane.element()), 0);

    await writer.scrollsTheRowSideways('Beat 3', 200);
    await laidOut();

    expect(fromTheLeft(label)).toBeCloseTo(line, 0);
    expect(textFromTheLeft(label)).toBeCloseTo(line, 0);
    expect(rightOf(label)).toBeCloseTo(rightOf(graph.pane.element()), 0);
  });

  it('overlaps no card, and keeps the parent’s label inside main in a window too short to centre the current row', async () => {
    const { stage, writer } = graphWith(aProject(twoBeats));
    await stage.fresh();
    await theViewport(1440, 400);
    await laidOut();
    await settled();
    await writer.clicks('Beat 2');
    await settled();
    await writer.clicks('Scene 1');
    await settled();

    const hidden = new Set(graph.look('hidden').elements());
    const drawn = everyCard().filter((card) => !hidden.has(card));
    for (const words of ['Beats', 'Scenes under Beat 2']) {
      const label = graph.label(words).element();
      for (const card of drawn) {
        expect(bottomOf(label) <= topOf(card) || topOf(label) >= bottomOf(card)).toBe(true);
      }
    }
    const parent = graph.label('Beats').element().getBoundingClientRect();
    const pane = graph.pane.element().getBoundingClientRect();
    expect(parent.top).toBeGreaterThanOrEqual(pane.top);
    expect(parent.bottom).toBeLessThanOrEqual(pane.bottom);
  });

  it('slides a label kept across a move with its row, within 400 ms', async () => {
    const { stage, writer } = graphWith(aProject(twoBeats));
    await stage.fresh();
    const before = labelsDrawn();

    await writer.clicks('Beat 1');
    const animations = moving();

    expect(animations.length).toBeGreaterThan(0);
    for (const animation of animations) {
      expect(animation.effect!.getComputedTiming().endTime).toBeLessThanOrEqual(400);
    }
    expect(movesOfLabels(before, labelsDrawn())).toEqual([]);

    await partWay();
    expect(movesOfLabels(before, labelsDrawn())).toEqual(['Story overview', 'Beats']);

    await settled();
    expect(movesOfLabels(before, labelsDrawn())).toEqual(['Story overview', 'Beats']);
  });
});

describe('scrolling a row', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const fiveBeatsWritten = async (current: string) => {
    const facets = { 'one-sentence-summary': aSentence };
    const mounted = graphWith(
      aProject(story(...Array.from({ length: 5 }, () => ({ ...beat(), facets })))),
    );
    await mounted.stage.fresh();
    await mounted.writer.clicks(current);
    await settled();
    return mounted;
  };

  const eightScenesUnderTheBeat = async () => {
    const mounted = graphWith(aProject(story(beat(...Array.from({ length: 8 }, () => scene())))));
    await mounted.stage.fresh();
    await mounted.writer.clicks('Beat 1');
    await settled();
    return mounted;
  };

  const beatLeft = (name: string): number => fromTheLeft(graph.piece(name).card.element());
  const scenesLeft = (name: string): number => fromTheLeft(graph.card('card', name).card.element());
  const opacityOf = (name: string): number =>
    Number(getComputedStyle(graph.card('card', name).card.element()).opacity);

  it('settles a dragged row with a card on the left line, without moving the writer', async () => {
    const { writer } = await eightScenesUnderTheBeat();

    await writer.dragsTheRow('Scene 3', 'Scene 2');
    await settled();

    expect(scenesLeft('Scene 2')).toBeCloseTo(line, 0);
    await expect.element(graph.card('current', 'Beat 1').card).toBeCurrent();
  });

  it.each([
    { what: 'child', current: 'The story', first: 'Beat 3' },
    { what: 'sibling', current: 'Beat 1', first: 'Beat 2' },
  ])(
    'scrolls the row when a drag starts on the sentence of a $what, leaving the focus and the writer where they were',
    async ({ current, first }) => {
      const { writer } = await fiveBeatsWritten(current);
      const { sentence } = graph.piece('Beat 3');

      await writer.dragsTheRowByTheSentenceOf('Beat 3', 'Beat 1');
      await settled();

      expect(beatLeft(first)).toBeCloseTo(line, 0);
      expect(selectedIn(sentence)).toBe('');
      expect(caretOf(sentence)).toBe(49);
      expect(selectedOnThePage()).toBe('');
      await expect.element(graph.card('current', current).card).toBeCurrent();
      await expect.element(graph.card('current', current).card).toHaveFocus();
    },
  );

  it('keeps a scrolled row still while a sentence in it is clicked', async () => {
    await commands.emulateReducedMotion('reduce');
    try {
      const { writer } = await fiveBeatsWritten('The story');
      await writer.scrollsTheRowSideways('Beat 1', 10_000);
      await expect.element(graph.scrolling).not.toBeInTheDocument();

      await writer.clicksTheSentenceOf('Beat 5');

      await expect.element(graph.card('current', 'Beat 5').card).toBeCurrent();
      await expect.element(graph.card('current', 'Beat 5').sentence).toHaveFocus();
    } finally {
      await commands.emulateReducedMotion('no-preference');
    }
  });

  it('keeps a row with the pointer when it is dragged just after the wheel scrolled it', async () => {
    const { writer } = await eightScenesUnderTheBeat();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await writer.scrollsTheRowSideways('Scene 2', 20);

    const scrolling = await scrollingThroughout(
      () => vi.advanceTimersByTime(150),
      () => writer.dragsTheRow('Scene 3', 'Scene 2'),
    );
    await settled();

    expect(scrolling).toContain(true);
    expect(scrolling).not.toContain(false);
    await expect.element(graph.scrolling).not.toBeInTheDocument();
  });

  it('settles a row the wheel scrolled when a press on it does not become a drag', async () => {
    const { writer } = await fiveBeatsWritten('Beat 1');
    await writer.scrollsTheRowSideways('Beat 1', 40);

    await writer.clicks('Beat 1');
    await expect.poll(() => beatLeft('Beat 1')).toBeCloseTo(line, 0);
  });

  it('scrolls a row sideways with the wheel, stopping at its last card', async () => {
    const { writer } = await eightScenesUnderTheBeat();

    await writer.scrollsTheRowSideways('Scene 1', 10_000);

    await expect.poll(() => scenesLeft('Scene 8')).toBeCloseTo(line, 0);
  });

  it('gives a scrolled row back its place when the pointer leaves it', async () => {
    const { writer } = await eightScenesUnderTheBeat();
    await writer.dragsTheRow('Scene 3', 'Scene 2');
    await settled();

    await writer.hovers('Beat 1');
    await settled();

    expect(scenesLeft('Scene 1')).toBeCloseTo(line, 0);
  });

  it('fades cards further from the left line, and lifts the row the pointer is on', async () => {
    const { writer } = await eightScenesUnderTheBeat();
    await writer.hovers('Beat 1');
    await settled();

    expect(opacityOf('Scene 1')).toBe(1);
    expect(opacityOf('Scene 2')).toBeLessThan(1);
    expect(opacityOf('Scene 4')).toBeLessThan(opacityOf('Scene 2'));

    await writer.hovers('Scene 2');
    await settled();

    expect(opacityOf('Scene 4')).toBe(1);
  });

  it('scrolls a row past the card that has the focus', async () => {
    const { writer } = await eightScenesUnderTheBeat();
    await writer.putsTheFocusOnNameButtonOf('Scene 8');
    await settled();

    await writer.scrollsTheRowSideways('Scene 8', -10_000);

    await expect.poll(() => scenesLeft('Scene 1')).toBeCloseTo(line, 0);
  });

  it('starts a scroll from where the focus has brought the row', async () => {
    const { writer } = await eightScenesUnderTheBeat();
    await writer.putsTheFocusOnNameButtonOf('Scene 8');
    await settled();

    await writer.scrollsTheRowSideways('Scene 8', 1);

    await expect.poll(() => scenesLeft('Scene 3')).toBeCloseTo(line, 0);
  });

  it('drags a row past the card that has the focus', async () => {
    const { writer } = await eightScenesUnderTheBeat();
    await writer.putsTheFocusOnNameButtonOf('Scene 1');
    await settled();

    await writer.dragsTheRow('Scene 3', 'Scene 2');
    await settled();

    expect(scenesLeft('Scene 2')).toBeCloseTo(line, 0);
  });

  it('brings a card into view when the keyboard reaches it in a scrolled row', async () => {
    const { writer } = await eightScenesUnderTheBeat();
    await writer.scrollsTheRowSideways('Scene 1', 10_000);
    await expect.poll(() => scenesLeft('Scene 8')).toBeCloseTo(line, 0);

    await writer.presses('Tab');
    await settled();

    await expect.element(graph.card('card', 'Scene 1').nameButton).toHaveFocus();
    expect(inMain(graph.card('card', 'Scene 1').card)).toBe(true);
  });

  it('keeps a card in view when the keyboard reaches it while the row is still being scrolled', async () => {
    const { writer } = await eightScenesUnderTheBeat();
    await writer.presses('Tab');
    await writer.scrollsTheRowSideways('Scene 1', 1);

    await writer.putsTheFocusOnNameButtonOf('Scene 8');
    await expect.element(graph.scrolling).not.toBeInTheDocument();
    await settled();

    expect(inMain(graph.card('card', 'Scene 8').card)).toBe(true);
  });

  it('brings the card with the focus back into view when the pointer leaves the row while it is still being scrolled', async () => {
    const { writer } = await eightScenesUnderTheBeat();
    await writer.putsTheFocusOnNameButtonOf('Scene 8');
    await settled();
    await writer.scrollsTheRowSideways('Scene 8', -10_000);

    await writer.hovers('Beat 1');
    await expect.element(graph.scrolling).not.toBeInTheDocument();
    await settled();

    expect(inMain(graph.card('card', 'Scene 8').card)).toBe(true);
  });

  it('lifts the row under a resting pointer after the current piece moves', async () => {
    const { writer } = await eightScenesUnderTheBeat();
    await writer.hovers('Scene 2');

    await writer.moves('↑');
    await writer.moves('↓');
    await settled();

    await expect.element(graph.card('current', 'Beat 1').card).toBeCurrent();
    expect(opacityOf('Scene 4')).toBe(1);
  });
});

describe('a graph taller than the window', () => {
  const lines = (count: number): string =>
    Array.from({ length: count }, (_, at) => `Line ${at + 1}`).join('\n');
  const long = { 'one-sentence-summary': aSentence, 'one-paragraph-summary': lines(40) };
  const theStory = graph.card('current', 'The story');
  const beatOne = graph.card('card', 'Beat 1');
  const paragraph = theStory.field('One-paragraph summary');
  const storyTop = (): number => topOf(theStory.card.element()) - topOf(graph.pane.element());
  const inPane = (name: string): boolean => inMain(theStory.buttonNamed(name));
  const beatLeft = (name: string): number => fromTheLeft(graph.card('card', name).card.element());

  const shownAt = async (project: Parameters<typeof graphWith>[0], width = 1100) => {
    const mounted = graphWith(project, width);
    await mounted.stage.fresh();
    await theViewport(width, 700);
    await laidOut();
    await settled();
    return mounted;
  };
  const aLongStory = () =>
    shownAt(aProject({ ...story(...Array.from({ length: 5 }, () => beat())), facets: long }));

  afterEach(async () => {
    await commands.emulateReducedMotion('no-preference');
  });

  it('scrolls to the row under a long card with the wheel', async () => {
    const { writer } = await aLongStory();
    expect(topOf(beatOne.card.element())).toBeGreaterThan(bottomOf(graph.pane.element()));

    await writer.scrollsToTheEndFrom('The story');

    await expect.poll(() => inMain(beatOne.card)).toBe(true);
    expect(bottomOf(beatOne.card.element())).toBeCloseTo(bottomOf(graph.pane.element()), 0);
  });

  it('stays where it is when everything fits', async () => {
    const { writer } = await shownAt(aProject(story(beat())));
    const before = boxes();

    await writer.scrollsToTheEndFrom('The story');
    await laidOut();

    expect(boxes()).toEqual(before);
  });

  it.each([
    { what: 'a scene under another beat', path: ['Beat 2'] },
    { what: 'the story, two rows up,', path: ['Beat 1', 'Scene 2'] },
  ])('has nothing to scroll to when $what is long but hidden', async ({ path }) => {
    const facets = { 'one-sentence-summary': lines(40) };
    const { writer } = await shownAt(
      aProject({
        ...story(beat(scene({ facets: { 'list-line': lines(40) } }), scene()), beat()),
        facets,
      }),
    );
    for (const piece of path) {
      await writer.clicks(piece);
      await settled();
    }
    const before = boxes();

    await writer.scrollsToTheEndFrom(path.at(-1)!);
    await laidOut();

    expect(boxes()).toEqual(before);
  });

  it('keeps a card the same width when a scrollbar appears beside it', async () => {
    await shownAt(aProject({ ...story(), facets: long }), 560);
    const width = widthOf(theStory.card.element());

    aScrollbarThatTakesRoom();
    await laidOut();
    await settled();
    await laidOut();

    expect(widthOf(theStory.card.element())).toBe(width);
  });

  it.each([
    { what: 'below the window', paragraph: 40, above: false },
    { what: 'cut off by its bottom', paragraph: 12, above: true },
  ])(
    'reaches a row $what with Tab, and shows its card whole',
    async ({ paragraph: count, above }) => {
      const { writer } = await shownAt(
        aProject({ ...story(beat()), facets: { 'one-paragraph-summary': lines(count) } }),
      );
      const bottom = bottomOf(graph.pane.element());
      expect(bottomOf(beatOne.card.element())).toBeGreaterThan(bottom);
      expect(bottomOf(beatOne.nameButton.element()) < bottom).toBe(above);

      await writer.putsTheFocusOnTheCardOf('The story');
      await writer.presses('Tab');
      await settled();

      await expect.element(beatOne.nameButton).toHaveFocus();
      expect(inMain(beatOne.card)).toBe(true);
    },
  );

  const slowly = (): void => setStyleOn(graph.pane, '--move', '1s');

  it.each([
    {
      what: 'the story is still growing on a move up to it',
      start: async (writer: Writer) => {
        await writer.clicks('Beat 1');
        await settled();
        slowly();
        await writer.moves('↑');
      },
    },
    {
      what: 'a card is still growing on a switch',
      start: async (writer: Writer) => {
        await writer.switchesTheCardOf('The story', 'Sentence');
        await settled();
        slowly();
        await writer.switchesTheCardOf('The story', 'Paragraph');
        await writer.presses('Esc');
      },
    },
  ])('shows the card whole that Tab reaches while $what', async ({ start }) => {
    const { writer } = await aLongStory();
    await start(writer);

    await writer.presses('Tab');
    await expect.element(beatOne.nameButton).toHaveFocus();
    expect(moving()).not.toEqual([]);

    await expect.poll(moving, { timeout: 5000 }).toEqual([]);
    await laidOut();
    expect(inMain(beatOne.card)).toBe(true);
  });

  it('leaves the graph at the top when the writer moves on before the card Tab reached is shown', async () => {
    const { writer } = await aLongStory();
    await writer.clicks('Beat 1');
    await settled();
    slowly();
    await writer.moves('↑');
    await writer.presses('Tab');
    await expect.element(beatOne.nameButton).toHaveFocus();

    await writer.presses('Shift+Tab');
    await expect.element(theStory.card).toHaveFocus();
    expect(moving()).not.toEqual([]);

    await expect.poll(moving, { timeout: 5000 }).toEqual([]);
    await laidOut();
    expect(storyTop()).toBeCloseTo(32, 0);
  });

  it('shows the button that Tab reaches in a card that is still growing', async () => {
    const { writer } = await aLongStory();
    await writer.switchesTheCardOf('The story', 'Sentence');
    await settled();
    slowly();
    await writer.switchesTheCardOf('The story', 'Paragraph');

    await writer.presses('Tab');
    await writer.presses('Tab');
    await expect.element(theStory.buttonNamed('Add a beat')).toHaveFocus();
    expect(moving()).not.toEqual([]);

    await expect.poll(moving, { timeout: 5000 }).toEqual([]);
    await laidOut();
    const button = theStory.buttonNamed('Add a beat').element();
    expect(bottomOf(button)).toBeLessThan(bottomOf(graph.pane.element()) + 1);
    expect(topOf(button)).toBeGreaterThan(topOf(graph.pane.element()));
  });

  it('keeps the end of a long text in view when it is pasted', async () => {
    const { writer } = await shownAt(aProject(story()));

    await writer.switchesTheCardOf('The story', 'Paragraph');
    await writer.types(lines(40), { piece: 'The story', facet: 'One-paragraph summary' });
    await laidOut();
    await settled();

    const end = bottomOf(paragraph.element());
    expect(end).toBeLessThanOrEqual(bottomOf(graph.pane.element()) + 2);
    expect(end).toBeGreaterThan(topOf(graph.pane.element()));
    await writer.scrollsToTheEndFrom('The story');
    await expect.poll(() => inPane('Add a beat')).toBe(true);
  });

  it('brings the end of the text into view on Enter, where the cursor goes', async () => {
    const { writer } = await aLongStory();

    await writer.putsTheFocusOnTheCardOf('The story');
    await writer.presses('Enter');
    await laidOut();

    await expect.element(paragraph).toHaveFocus();
    expect(bottomOf(paragraph.element())).toBeLessThanOrEqual(bottomOf(graph.pane.element()) + 2);
  });

  it('brings the last stop of a long card into view when Shift+Tab goes round from the first', async () => {
    const { writer } = await aLongStory();
    await writer.putsTheFocusInTheFacetOf('The story', 'One-paragraph summary');
    await writer.presses('Shift+Tab');
    await writer.presses('Shift+Tab');
    await expect.element(theStory.buttonNamed('Sentence')).toHaveFocus();
    await writer.scrollsToTheEndFrom('The story');
    await expect.poll(() => inMain(beatOne.card)).toBe(true);

    await writer.presses('Shift+Tab');

    await expect.element(theStory.actions.openBeside).toHaveFocus();
    expect(inMain(theStory.actions.openBeside)).toBe(true);
  });

  it.each(['no-preference', 'reduce'] as const)(
    'starts at the top of the graph on another long piece, with motion set to %s',
    async (motion) => {
      await commands.emulateReducedMotion(motion);
      const { writer } = await shownAt(
        aProject({
          ...story({ ...beat(), facets: { 'one-sentence-summary': lines(40) } }),
          facets: long,
        }),
      );
      const pane = topOf(graph.pane.element());
      await writer.putsTheFocusInTheFacetOf('The story', 'One-paragraph summary');
      await writer.presses('Esc');
      expect(topOf(theStory.card.element())).toBeLessThan(pane);

      await writer.moves('↓');
      await settled();

      await expect.element(graph.card('current', 'Beat 1').card).toBeCurrent();
      expect(topOf(graph.card('card', 'The story').card.element())).toBe(pane + 32);
    },
  );

  it('starts at the top of the story when its words are clicked from a beat', async () => {
    await commands.emulateReducedMotion('reduce');
    const { writer } = await aLongStory();
    await writer.scrollsToTheEndFrom('The story');
    await expect.poll(() => inMain(beatOne.card)).toBe(true);
    await writer.clicks('Beat 1');

    await writer.clicksTheSentenceOf('The story');

    await expect.element(paragraph).toHaveFocus();
    expect(storyTop()).toBeCloseTo(32, 0);
  });

  it('leaves a card that is still growing to its motion while the writer types in it', async () => {
    const { writer } = await shownAt(
      aProject(story({ ...beat(), facets: { 'one-sentence-summary': lines(12) } })),
    );
    await writer.clicksTheSentenceOf('Beat 1');
    holdMoves();
    const { card, sentence } = graph.card('current', 'Beat 1');
    const height = heightOf(card.element());
    const into = topOf(sentence.element()) - topOf(card.element());

    await writer.presses('Control+End');
    await writer.presses('a');

    expect(heightOf(card.element())).toBe(height);
    expect(topOf(sentence.element()) - topOf(card.element())).toBe(into);
    finishMoves();
  });

  it('moves every card from where it was scrolled to, without a jump', async () => {
    const { writer } = await aLongStory();
    await writer.scrollsToTheEndFrom('The story');
    await expect.poll(() => inMain(beatOne.card)).toBe(true);
    const before = frameNow();

    await writer.clicks('Beat 1');
    expect(holdNewMovesAtTheirStart()).toBeGreaterThan(0);
    const started = frameNow();
    finishMoves();
    const landed = frameNow();

    for (const name of ['The story', 'Beat 1', 'Beat 2']) {
      expect(movedBy(before, started, name)).toBeLessThan(1);
      expect(movedBy(before, landed, name)).toBeGreaterThan(1);
    }
  });

  it('moves nothing over time on a move while scrolled, under reduced motion', async () => {
    await commands.emulateReducedMotion('reduce');
    const { writer } = await aLongStory();
    await writer.scrollsToTheEndFrom('The story');
    await expect.poll(() => inMain(beatOne.card)).toBe(true);

    await writer.clicks('Beat 1');

    expect(moving()).toEqual([]);
    expect(inMain(graph.card('card', 'The story').card)).toBe(true);
  });

  it.each([
    { what: 'with a row under it', beats: [beat()] },
    { what: 'with nothing under it', beats: [] },
  ])('eases back as a card $what shrinks on a switch, without a jump', async ({ beats }) => {
    const { writer } = await shownAt(aProject({ ...story(...beats), facets: long }));
    await writer.putsTheFocusInTheFacetOf('The story', 'One-paragraph summary');
    await writer.presses('Shift+Tab');
    await writer.presses('Shift+Tab');
    await expect.element(theStory.buttonNamed('Sentence')).toHaveFocus();
    await writer.scrollsToTheEndFrom('The story');
    await expect.poll(storyTop).toBeLessThan(-400);
    await laidOut();
    const before = topOf(theStory.card.element());

    await writer.presses('Enter');
    expect(holdNewMovesAtTheirStart()).toBeGreaterThan(0);
    expect(topOf(theStory.card.element())).toBeCloseTo(before, 0);

    finishMoves();
    await laidOut();
    expect(storyTop()).toBeCloseTo(32, 0);
  });

  it('lets a lifted row go when a scroll takes it from under a resting pointer', async () => {
    const { writer } = await aLongStory();
    const fourth = (): string =>
      getComputedStyle(graph.card('card', 'Beat 4').card.element()).opacity;
    await writer.scrollsToTheEndFrom('The story');
    await expect.poll(() => inMain(beatOne.card)).toBe(true);
    await writer.hovers('Beat 1');
    await expect.poll(fourth).toBe('1');

    await writer.putsTheFocusInTheFacetOf('The story', 'One-paragraph summary');
    await writer.presses('Control+Home');

    await expect.poll(() => inMain(beatOne.card)).toBe(false);
    await expect.poll(fourth).toBe('0.5');
  });

  it('scrolls a row sideways while the graph is scrolled down, and never the graph itself', async () => {
    const { writer } = await aLongStory();
    await writer.scrollsToTheEndFrom('The story');
    await expect.poll(() => inMain(beatOne.card)).toBe(true);
    const storyLeft = leftOf(theStory.card.element());

    await writer.scrollsTheRowSideways('Beat 1', 10_000);

    await expect.poll(() => beatLeft('Beat 5')).toBeCloseTo(line, 0);
    expect(leftOf(theStory.card.element())).toBe(storyLeft);
  });
});

describe('moving the current piece', () => {
  it('moves to the parent with ↑, and across the level with → and ←', async () => {
    const { stage, writer } = graphWith(aProject(story(beat(), beat(), beat())));
    await stage.fresh();
    await writer.clicks('Beat 2');

    await writer.presses('ArrowRight');
    await expect.element(graph.card('current', 'Beat 3').card).toBeCurrent();

    await writer.presses('ArrowLeft');
    await expect.element(graph.card('current', 'Beat 2').card).toBeCurrent();

    await writer.presses('ArrowUp');
    await expect.element(graph.card('current', 'The story').card).toBeCurrent();
  });

  it('moves the current piece with → from a sibling’s name button', async () => {
    const { stage, writer } = graphWith(aProject(story(beat(), beat(), beat(), beat())));
    await stage.fresh();
    await writer.clicks('Beat 3');

    await writer.putsTheFocusOnNameButtonOf('Beat 1');
    await writer.presses('ArrowRight');

    await expect.element(graph.card('current', 'Beat 4').card).toBeCurrent();
    await expect.element(graph.on('current').card).toHaveFocus();
  });

  it('moves the current piece with ↓ from the add button', async () => {
    const { stage, writer } = graphWith(aProject(story(beat(scene()))));
    await stage.fresh();
    await writer.clicks('Beat 1');

    expect(graph.on('current').buttons.elements()[0]).toBe(
      graph.on('current').actions.addAScene.element(),
    );
    await writer.putsTheFocusOnTheAddButtonOf('Beat 1');
    await writer.presses('ArrowDown');

    await expect.element(graph.card('current', 'Scene 1').card).toBeCurrent();
    await expect.element(graph.on('current').card).toHaveFocus();
  });

  it('still presses a name button with Enter and with Space', async () => {
    const { stage, writer } = graphWith(aProject(story(beat(), beat(), beat(), beat(), beat())));
    await stage.fresh();
    await writer.clicks('Beat 3');

    await writer.putsTheFocusOnNameButtonOf('Beat 1');
    await writer.presses('Enter');
    await expect.element(graph.card('current', 'Beat 1').card).toBeCurrent();

    await writer.clicks('Beat 3');
    await writer.putsTheFocusOnNameButtonOf('Beat 5');
    await writer.presses('Space');
    await expect.element(graph.card('current', 'Beat 5').card).toBeCurrent();
  });

  it('leaves the current piece where it is while the cursor is in a sentence', async () => {
    const { stage, sees, writer } = graphWith(aProject(story(beat())));
    await stage.fresh();
    await writer.clicks('Beat 1');
    await writer.presses('Enter');
    await writer.presses('ArrowRight');

    await expect.element(graph.card('current', 'Beat 1').card).toBeCurrent();
    await sees.focusIsIn('Beat 1', 'One-sentence summary');
  });

  it("puts the cursor on the current piece's card with Esc, and the arrows then move the current piece", async () => {
    const { stage, writer } = graphWith(aProject(story(beat(), beat())));
    await stage.fresh();
    await writer.clicks('Beat 1');
    await writer.presses('Enter');
    await writer.presses('Escape');

    await expect.element(graph.on('current').card).toHaveFocus();
    await expect.element(graph.card('current', 'Beat 1').card).toBeCurrent();

    await writer.presses('ArrowRight');
    await expect.element(graph.card('current', 'Beat 2').card).toBeCurrent();
  });

  it("puts the cursor in the current piece's sentence with Enter", async () => {
    const { stage, sees, writer } = graphWith(aProject(story(beat())));
    await stage.fresh();
    await writer.clicks('Beat 1');
    await writer.presses('Enter');

    await sees.focusIsIn('Beat 1', 'One-sentence summary');
  });

  it("leaves the cursor on the new current piece's card after a key, a sibling, a card and a story card", async () => {
    const { stage, writer } = graphWith(aProject(story(beat(), beat(), beat())));
    await stage.fresh();
    await writer.clicks('The story');

    await writer.presses('ArrowDown');
    await expect.element(graph.card('current', 'Beat 1').card).toBeCurrent();
    await expect.element(graph.on('current').card).toHaveFocus();

    await writer.clicks('Beat 2');
    await expect.element(graph.card('current', 'Beat 2').card).toBeCurrent();
    await expect.element(graph.on('current').card).toHaveFocus();

    await writer.clicks('The story');
    await expect.element(graph.card('current', 'The story').card).toBeCurrent();
    await expect.element(graph.on('current').card).toHaveFocus();

    await writer.clicks('Beat 3');
    await expect.element(graph.card('current', 'Beat 3').card).toBeCurrent();
    await expect.element(graph.on('current').card).toHaveFocus();
  });

  it('leaves the siblings beside the current piece out of the tab order, and moves the current piece along them with the arrows', async () => {
    const { stage, writer } = graphWith(aProject(story(beat(), beat(), beat(), beat(), beat())));
    await stage.fresh();
    await writer.clicks('Beat 3');

    const siblings = graph.look('sibling');
    expect(siblings.elements()).toHaveLength(4);
    for (const name of ['Beat 1', 'Beat 2', 'Beat 4', 'Beat 5']) {
      await expect.element(graph.card('sibling', name).card).toHaveAttribute('tabindex', '-1');
      await expect
        .element(graph.card('sibling', name).nameButton)
        .toHaveAttribute('tabindex', '-1');
    }
    await expect.element(graph.on('current').card).toHaveFocus();

    const reached: string[] = [];
    for (let at = 0; at < 10; at += 1) {
      await writer.presses('Tab');
      const sibling = ['Beat 1', 'Beat 2', 'Beat 4', 'Beat 5'].find((name) =>
        holdsTheFocus(graph.card('sibling', name).card),
      );
      if (sibling !== undefined) reached.push(sibling);
    }
    expect(reached).toEqual([]);

    await writer.clicks('Beat 3');
    await writer.presses('ArrowRight');
    await expect.element(graph.card('current', 'Beat 4').card).toBeCurrent();
    await expect.element(graph.on('current').card).toHaveFocus();

    await writer.presses('ArrowLeft');
    await expect.element(graph.card('current', 'Beat 3').card).toBeCurrent();
    await expect.element(graph.on('current').card).toHaveFocus();
  });

  it('moves the current piece to a piece another row stops on with Enter', async () => {
    const { stage, writer } = graphWith(aProject(story(beat(scene()))));
    await stage.fresh();
    await writer.clicks('Beat 1');
    await writer.clicks('Scene 1');

    await writer.presses('Shift+Tab');
    await expect.element(graph.card('card', 'Beat 1').nameButton).toHaveFocus();

    await writer.presses('Enter');
    await expect.element(graph.card('current', 'Beat 1').card).toBeCurrent();
    await expect.element(graph.on('current').card).toHaveFocus();
  });

  it('leaves the current piece where it is when an arrow key is held with a modifier', async () => {
    const { stage, writer } = graphWith(aProject(story(beat())));
    await stage.fresh();
    await writer.clicks('Beat 1');

    const held = await altKeySeenFor('ArrowRight', () => writer.presses('Alt+ArrowRight'));

    expect(held).toEqual([true]);
    await expect.element(graph.card('current', 'Beat 1').card).toBeCurrent();
  });

  it('moves the current piece to a piece whose sentence is clicked, with the cursor in it', async () => {
    const { stage, sees, writer } = graphWith(aProject(story(beat())));
    await stage.fresh();
    await writer.clicksTheSentenceOf('Beat 1');

    await expect.element(graph.card('current', 'Beat 1').card).toBeCurrent();
    await sees.focusIsIn('Beat 1', 'One-sentence summary');
  });

  describe('to the story by a click on the words of its card', () => {
    const summary = { 'one-sentence-summary': aSentence };

    it('puts the cursor in the paragraph it shows once that is written', async () => {
      const facets = { ...summary, 'one-paragraph-summary': 'She rows out. The boat sinks.' };
      const { stage, sees, writer } = graphWith(aProject({ ...story(beat()), facets }));
      await stage.fresh();
      await writer.clicks('Beat 1');
      await settled();

      await writer.clicksTheSentenceOf('The story');

      await expect.element(graph.card('current', 'The story').card).toBeCurrent();
      await sees.focusIsIn('The story', 'One-paragraph summary');
    });

    it('puts the cursor in the sentence while no paragraph is written', async () => {
      const { stage, sees, writer } = graphWith(aProject({ ...story(beat()), facets: summary }));
      await stage.fresh();
      await writer.clicks('Beat 1');
      await settled();

      await writer.clicksTheSentenceOf('The story');

      await expect.element(graph.card('current', 'The story').card).toBeCurrent();
      await sees.focusIsIn('The story', 'One-sentence summary');
    });
  });

  // shortcut: a click lands by the letters of the field, set larger than the words shown over it, so the ninth letter shown is the field's sixth; expect 8 when the two are set alike.
  it.each([
    { what: 'child', current: 'The story' },
    { what: 'sibling', current: 'Beat 1' },
  ])('puts the cursor in the sentence of a $what where it is clicked', async ({ current }) => {
    const facets = { 'one-sentence-summary': aSentence };
    const { stage, writer } = graphWith(
      aProject(story({ ...beat(), facets }, { ...beat(), facets })),
    );
    await stage.fresh();
    await writer.clicks(current);
    await settled();
    const { shown, sentence } = graph.piece('Beat 2');

    await writer.clicksTheSentenceOf('Beat 2', pointOn(shown(aSentence), 8, sentence));

    await expect.element(graph.card('current', 'Beat 2').card).toBeCurrent();
    await expect.element(sentence).toHaveFocus();
    expect(caretOf(sentence)).toBe(5);
  });

  it("never tabs into a sentence that is not the current piece's", async () => {
    const { stage, writer } = graphWith(aProject(story(beat())));
    await stage.fresh();

    const strayed: string[] = [];
    for (let at = 0; at < 20; at += 1) {
      await writer.presses('Tab');
      for (const look of ['card', 'sibling'] as const) {
        for (const card of graph.look(look).elements()) {
          const piece = nameOf(card);
          if (holdsTheFocus(graph.card(look, piece).sentence)) strayed.push(piece);
        }
      }
    }

    expect(strayed).toEqual([]);
  });

  it('reaches the sentence of the piece it moved to with Enter, and not through the press', async () => {
    const { stage, writer } = graphWith(aProject(story(beat())));
    await stage.fresh();
    await writer.clicks('Beat 1');

    await expect
      .element(graph.card('card', 'The story').sentence)
      .toHaveAttribute('tabindex', '-1');

    const reached: string[] = [];
    for (let at = 0; at < 10; at += 1) {
      await writer.presses('Tab');
      for (const piece of ['Beat 1', 'The story']) {
        if (holdsTheFocus(graph.piece(piece).sentence)) reached.push(piece);
      }
    }

    expect(reached).toEqual([]);

    await writer.clicks('Beat 1');
    await writer.presses('Enter');

    await expect.element(graph.on('current').sentence).toHaveFocus();
  });

  it('never puts the cursor on the add button through the press', async () => {
    const { stage, writer } = graphWith(aProject(story(beat())));
    await stage.fresh();
    await writer.clicks('Beat 1');

    const held = await buttonsFocused(() => writer.addsUnder('Beat 1', 'scene'));

    expect(held).toEqual([]);
  });

  it('moves the current piece to the new scene, and ↑ then ↓ returns to it', async () => {
    const { stage, sees, writer } = graphWith(aProject(story(beat())));
    await stage.fresh();
    await writer.clicks('Beat 1');
    await writer.addsUnder('Beat 1', 'scene');

    await expect.element(graph.card('current', 'Scene 1').card).toBeCurrent();
    await sees.focusIsIn('Scene 1', 'List line');

    await writer.presses('Escape');
    await writer.presses('ArrowUp');
    await expect.element(graph.card('current', 'Beat 1').card).toBeCurrent();

    await writer.presses('ArrowDown');
    await expect.element(graph.card('current', 'Scene 1').card).toBeCurrent();
  });

  it('leaves the fields of the card it leaves out of the tab order, after adding a scene', async () => {
    const { stage, writer } = graphWith(aProject(story(beat())));
    await stage.fresh();
    await writer.clicks('Beat 1');

    await writer.presses('Enter');
    await writer.presses('Tab');
    await writer.presses('Enter');

    await expect.element(graph.card('current', 'Scene 1').card).toBeCurrent();
    await expect.element(graph.on('current').fields.first()).toHaveFocus();

    await expect.element(graph.card('card', 'Beat 1').sentence).toHaveAttribute('tabindex', '-1');

    await writer.presses('Shift+Tab');
    expect(holdsTheFocus(graph.card('card', 'Beat 1').card)).toBe(false);
  });

  it("takes the fields of the current piece's card out of the tab order when the cursor leaves with no focusin", async () => {
    const { stage, writer } = graphWith(aProject(story(beat())));
    await stage.fresh();
    await writer.clicks('Beat 1');
    await writer.presses('Enter');
    await expect.element(graph.on('current').sentence).toHaveAttribute('tabindex', '0');

    await writer.clicksAwayFromTheGraph();

    await expect.element(graph.on('current').sentence).toHaveAttribute('tabindex', '-1');
  });

  it('puts the cursor on the card the writer clicks, the current one or another', async () => {
    const { stage, writer } = graphWith(aProject(story(beat())));
    await stage.fresh();
    await writer.clicks('Beat 1');
    await writer.presses('Enter');
    await expect.element(graph.on('current').sentence).toHaveFocus();

    await writer.clicksTheNameOf('Beat 1');
    await expect.element(graph.on('current').card).toHaveFocus();

    await writer.clicksTheNameOf('The story');
    await expect.element(graph.card('current', 'The story').card).toBeCurrent();
    await expect.element(graph.on('current').card).toHaveFocus();
  });

  it('draws the ring on the card whose name the writer clicks', async () => {
    const { stage, writer } = graphWith(aProject(story(beat())));
    await stage.fresh();
    await writer.clicksTheNameOf('Beat 1');

    await expectRingDrawn(graph.on('current').card);
  });

  it('draws the ring on the card the writer clicks at its border', async () => {
    const { stage, writer } = graphWith(aProject(story(beat())));
    await stage.fresh();
    await writer.clicksTheBorderOf('Beat 1');

    await expectRingDrawn(graph.on('current').card);
  });
});

describe('what a tree says about focus', () => {
  it('marks the name button and the field that hold focus, and nothing once the focus leaves the graph', async () => {
    const { stage, sees, writer } = graphWith(aProject(story(beat(scene(), scene()))));
    await stage.fresh();
    await writer.clicks('Beat 1');

    const marked = async (): Promise<readonly string[]> => {
      const lines = printing(await sees.tree(true));
      const at = lines.findIndex((line) => line.includes('[active]'));
      const markedLine = at < 0 ? undefined : lines[at];
      if (markedLine === undefined) return [];
      const card =
        lines
          .slice(0, at)
          .filter((line) => line.includes('group "'))
          .at(-1) ?? '';
      return [card.trim(), markedLine.trim()];
    };

    await writer.putsTheFocusOnNameButtonOf('Scene 2');
    await sees.focusIsOnTheName('Scene 2');
    expect(await marked()).toEqual(['- group "Scene 2":', '- button "Scene 2" [active]']);

    await writer.putsTheFocusInTheFacetOf('Scene 1', 'List line');
    await sees.focusIsIn('Scene 1', 'List line');
    expect(await marked()).toEqual(['- group "Scene 1":', '- textbox "List line" [active]']);

    await writer.clicksAwayFromTheGraph();
    expect(await marked()).toEqual([]);
  });
});

const moves: ReadonlyArray<{
  readonly what: string;
  readonly play: (writer: Writer) => Promise<void>;
}> = [
  {
    what: 'a click on a card',
    play: async (writer) => {
      await writer.clicks('Beat 1');
    },
  },
  {
    what: 'a click on a sibling',
    play: async (writer) => {
      await writer.clicks('Beat 1');
      await settled();
      await writer.clicks('Beat 2');
    },
  },
  {
    what: 'an arrow key',
    play: async (writer) => {
      await writer.clicks('Beat 1');
      await settled();
      await writer.presses('ArrowRight');
    },
  },
];

describe('the motion of a move', () => {
  it('brings a new card out of the middle of the card it is added under', async () => {
    const { stage, writer } = graphWith(aProject(story(beat())));
    await stage.fresh();
    await settled();
    const middle = middleOf(graph.on('current').card.element());

    await writer.addsUnder('The story', 'beat');
    const added = graph.card('current', 'Beat 2').card;
    await expect.element(added).toBeCurrent();
    expect(holdNewMovesAtTheirStart()).toBeGreaterThan(0);

    expect(middleOf(added.element())).toBeCloseTo(middle, 0);
    finishMoves();
  });

  it.each(moves)('keeps every animation of $what within 400 ms, easing out', async ({ play }) => {
    const { stage, writer } = graphWith(aProject(story(beat(), beat(), beat())));
    await stage.fresh();

    await play(writer);
    const animations = moving();

    expect(animations.length).toBeGreaterThan(0);
    for (const animation of animations) {
      const timing = animation.effect!.getComputedTiming();
      expect(timing.endTime).toBeLessThanOrEqual(400);
      expect(easesOut(timing.easing)).toBe(true);
    }
  });

  it('draws the page without moving anything', async () => {
    const { stage } = graphWith(aProject(story(beat(scene()))));
    await stage.fresh();

    expect(moving()).toEqual([]);
  });

  it('changes a card’s look without starting a transition of its own, ending at a fresh draw’s size', async () => {
    const atRest = graphWith(aProject(story(beat())));
    await atRest.stage.fresh();
    await atRest.writer.addsUnder('Beat 1', 'scene');
    await settled();
    const rest = boxes();

    const moved = graphWith(aProject(story(beat())));
    await moved.stage.fresh();
    await moved.writer.addsUnder('Beat 1', 'scene');
    const started = startedTransitions();
    await settled();
    await laidOut();
    await settled();

    expect(started.filter(({ easing }) => !easesOut(easing))).toEqual([]);
    expect(boxes()).toEqual(rest);
  });

  it('keeps a piece leaving the graph out of reach while it fades', async () => {
    const { stage, writer } = graphWith(aProject(story(beat(scene()))));
    await stage.fresh();
    await writer.clicks('Beat 1');
    await settled();

    await writer.clicks('The story');

    for (let at = 0; at < 12; at += 1) {
      await writer.presses('Tab');
      expect(holdsTheFocus(graph.card('hidden', 'Scene 1').card)).toBe(false);
    }

    await expect.element(graph.card('hidden', 'Scene 1').card).toHaveAttribute('inert');
  });

  it('resizes part-way through a move without cutting it short, ending where a resize at rest does', async () => {
    const atRest = graphWith(aProject(story(beat(), beat())));
    await atRest.stage.fresh();
    await atRest.writer.clicks('Beat 1');
    await settled();
    narrowThePane(720);
    await laidOut();
    await settled();
    const rest = boxes();

    const resized = graphWith(aProject(story(beat(), beat())));
    await resized.stage.fresh();
    await resized.writer.clicks('Beat 1');
    narrowThePane(720);
    await laidOut();
    expect(moving().length).toBeGreaterThan(0);
    await settled();
    await laidOut();
    await settled();

    expect(boxes()).toEqual(rest);
  });

  it('keeps a move made during a move running, and comes to rest without a jump', async () => {
    const { stage, writer } = graphWith(aProject(story(beat(), beat())));
    await stage.fresh();
    setStyleOn(graph.pane, '--move', '2s');
    await writer.clicks('Beat 1');
    await partWay();

    await writer.presses('ArrowRight');
    await laidOut();
    expect(moving().length).toBeGreaterThan(0);

    bringMovesToTheirLastMoment();
    const arriving = frameNow();
    await settled();
    await laidOut();
    await settled();

    expect(stepInto(arriving, frameNow())).toBeLessThan(1);
  });

  it('starts a second move from where the first has got to, without jumping a card', async () => {
    const { stage, writer } = graphWith(aProject(story(beat(), beat())));
    await stage.fresh();
    await writer.clicks('Beat 1');
    await partWay();
    holdMoves();
    expect(moving().length).toBeGreaterThan(0);
    const storyName = nameOf(graph.card('card', 'The story').card.element());
    const before = frameNow();

    await writer.presses('ArrowRight');
    await laidOut();
    expect(holdNewMovesAtTheirStart()).toBeGreaterThan(0);
    const restarted = frameNow();
    finishMoves();
    const landed = frameNow();

    expect(movedBy(before, restarted, storyName)).toBeLessThan(1);
    expect(movedBy(before, landed, storyName)).toBeGreaterThan(1);
  });

  it('takes quick arrow presses while a move runs, landing on the piece the last one aims at and running to its end', async () => {
    const { stage, writer } = graphWith(aProject(story(beat(), beat(), beat(), beat(), beat())));
    await stage.fresh();
    await writer.clicks('Beat 5');
    await settled();

    let pressed = 0;
    const frames = await recorded(async () => {
      await writer.presses('ArrowLeft');
      expect(moving().length).toBeGreaterThan(0);
      await writer.presses('ArrowLeft');
      pressed = performance.now();
      await writer.presses('ArrowLeft');
      await settled();
    });

    await expect.element(graph.card('current', 'Beat 2').card).toBeCurrent();
    const after = frames.filter((frame) => frame.at > pressed && frame.running > 0);
    expect((after.at(-1)?.at ?? pressed) - pressed).toBeGreaterThan(160);
  });

  describe('under reduced motion', () => {
    afterEach(async () => {
      await commands.emulateReducedMotion('no-preference');
    });

    it.each(moves)('moves nothing for $what', async ({ play }) => {
      const { stage, writer } = graphWith(aProject(story(beat(), beat(), beat())));
      await commands.emulateReducedMotion('reduce');
      await stage.fresh();

      await play(writer);

      expect(moving()).toEqual([]);
    });
  });
});

describe('the motion of switching a card to another of its facets', () => {
  const facets = {
    'one-sentence-summary': aSentence,
    'one-paragraph-summary': Array.from({ length: 5 }, () => `${aSentence}.`).join(' '),
  };
  const theStory = graph.card('current', 'The story');
  const beatRow = (): number => topOf(graph.card('card', 'Beat 1').card.element());

  const showing = async (facet: string): Promise<Writer> => {
    const { stage, writer } = graphWith(aProject({ ...story(beat()), facets }));
    await stage.fresh();
    await writer.switchesTheCardOf('The story', facet);
    await settled();
    await laidOut();
    await settled();
    return writer;
  };

  const switches = [
    { what: 'to a longer facet', from: 'Sentence', to: 'Paragraph' },
    { what: 'to a shorter facet', from: 'Paragraph', to: 'Sentence' },
  ] as const;

  it.each(switches)(
    'keeps the top of the card still and eases the row under it on a switch $what',
    async ({ from, to }) => {
      const writer = await showing(from);
      const before = beatRow();

      const frames = await recorded(async () => {
        await writer.switchesTheCardOf('The story', to);
        for (const animation of moving()) {
          const timing = animation.effect!.getComputedTiming();
          expect(timing.endTime).toBeLessThanOrEqual(400);
          expect(easesOut(timing.easing)).toBe(true);
        }
        await settled();
      });

      const after = beatRow();
      const rowTops = frames.map(({ boxes: at }) => at.get('Beat 1')!.top);
      const cardTops = frames.map(({ boxes: at }) => at.get('The story')!.top);
      const [low, high] = [Math.min(before, after), Math.max(before, after)];
      expect(high - low).toBeGreaterThan(50);
      expect(Math.max(...cardTops) - Math.min(...cardTops)).toBeLessThan(0.1);
      expect(rowTops.filter((top) => top > low + 1 && top < high - 1)).not.toEqual([]);
    },
  );

  it.each(switches)(
    'eases the box of the card and its add button with the row on a switch $what',
    async ({ from, to }) => {
      const writer = await showing(from);
      const edges = (): readonly number[] => [
        bottomOf(theStory.facet.element()),
        bottomOf(theStory.buttonNamed('Add a beat').element()),
      ];
      const before = edges();

      await writer.switchesTheCardOf('The story', to);
      holdMoves();
      const started = edges();
      finishMoves();
      const after = edges();

      for (const [at, edge] of started.entries()) {
        expect(Math.abs(after[at]! - before[at]!)).toBeGreaterThan(50);
        expect(Math.abs(edge - after[at]!)).toBeGreaterThan(5);
      }
    },
  );

  describe('under reduced motion', () => {
    afterEach(async () => {
      await commands.emulateReducedMotion('no-preference');
    });

    it.each(switches)('moves everything in one step on a switch $what', async ({ from, to }) => {
      await commands.emulateReducedMotion('reduce');
      const writer = await showing(from);
      const before = beatRow();

      await writer.switchesTheCardOf('The story', to);
      const landed = beatRow();
      expect(moving()).toEqual([]);

      await laidOut();
      expect(Math.abs(landed - before)).toBeGreaterThan(50);
      expect(beatRow()).toBe(landed);
    });
  });
});

describe('the keyboard after switching a card to another of its facets', () => {
  it('tabs on from the switch to the facet it shows, and back', async () => {
    const facets = { 'one-sentence-summary': aSentence, 'one-paragraph-summary': aSentence };
    const { stage, sees, writer } = graphWith(aProject({ ...story(beat()), facets }));
    await stage.fresh();
    await writer.switchesTheCardOf('The story', 'Sentence');
    await expect.element(graph.on('current').buttonNamed('Sentence')).toHaveFocus();

    await writer.presses('Tab');
    await expect.element(graph.on('current').buttonNamed('Paragraph')).toHaveFocus();
    await writer.presses('Tab');
    await sees.focusIsIn('The story', 'One-sentence summary');

    await writer.presses('Shift+Tab');
    await writer.presses('Enter');
    await expect.element(graph.on('current').buttonNamed('Paragraph')).toHaveFocus();
    await writer.presses('Tab');
    await sees.focusIsIn('The story', 'One-paragraph summary');
  });
});

const files = import.meta.glob<string>('/src/ui/project/graph/scenarios/*.approved.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

playScenarioFiles(files, () => vitestBrowserDriver(), graphScenarioSteps);
