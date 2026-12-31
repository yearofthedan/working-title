import { afterEach, describe, expect, inject, it, vi } from 'vite-plus/test';
import { commands } from 'vite-plus/test/browser';
import type { PieceView } from '../../../application/project/project';
import {
  bottomOfTheTextIn,
  focusWithoutScrolling,
  lineHeightOf,
  pressedAndMoved,
  scrollHeightOf,
  scrollTo,
  theMiddleOf,
  textHeightOf,
  whatCoversTheTopOf,
  writerCanScroll,
} from './test-helpers/measures';
import { settled } from '../../../test-helpers/drivers/driver';
import { aFakeTimer, type FakeTimer } from '../../../test-helpers/folders/fake-timer';
import { easesOut } from '../test-helpers/frames';
import {
  bringMovesToTheirLastMoment,
  finishMoves,
  holdMoves,
  holdNewMovesAtTheirStart,
  moving,
  partWay,
} from '../../test-helpers/staging';
import { theViewport } from '../test-helpers/staging';
import { vitestBrowserDriver } from '../../test-helpers/vitest-browser.driver';
import { panelWriterOn, type PanelWriter } from './panel.dsl';
import type { Panel } from './panel.dom';
import {
  aGuidedBeat,
  mountThePanel,
  placeAFieldBesideThePanel,
  placeTheGraphBesideThePanel,
  theAppClosesThePanel,
  theAppLeavesTheProject,
  theAppOpensThePanelAgain,
  theAppSetsAField,
  theAppShowsAChangedFile,
  theAppShowsHelp,
  theBeat,
  theFieldBesideThePanel,
  theGraphBesideThePanel,
} from './panel.harness';
import {
  keysHeardOnThePage,
  onTheNextPress,
  releasesAndMenusSeenOnThePage,
  theNextReleaseIsLostToAMenu,
  theFieldOutsideThePanel,
  thePanelOn,
} from './panel.page-object';
import {
  bottomOf,
  caretOf,
  heightOf,
  roomBetween,
  selectedIn,
  selectedOnThePage,
  topOf,
  widthOf,
} from '../test-helpers/measures';

const writer = panelWriterOn(vitestBrowserDriver(), theBeat.name);

const theMostLinesTheParagraphShows = 6;
const theLeastLinesThePageShows = 8;
const onePixelOfRounding = 1;
const longerThanADoubleClick = 500;

const theSentence = 'One-sentence summary';
const theParagraph = 'Paragraph';
const thePage = 'Page';
const theText = 'Maren rows out before first light';

const holding = (sentence: string, paragraph: string): PieceView => ({
  ...theBeat,
  facets: [{ id: 'one-sentence-summary', label: theSentence, text: sentence }],
  longFacets: [{ id: 'paragraph', label: theParagraph, text: paragraph }],
});

const longParagraph =
  'Maren finds the ship\u2019s log in the harbourmaster\u2019s office, its pages for the night of the sinking torn out, and the harbourmaster lies about who took them until she sees the sinking was no accident at all.';

const aParagraphOfTwelveLines = `Maren rows out before first light.
The chart is weighted under a stone.
The bell rings, and no hand is near.
She counts the marks on the chart.
One mark is not on the old chart.
The log is torn where the night was.
The harbourmaster looks at the door.
Her husband\u2019s boat went down in calm.
She writes it down under her coat.
By noon the wind turns and the lamp dies.
A stranger waits with a crate of pages.
He says the sinking was no accident.`;

const aPageOfFortySentences = `The lamp on the point went dark before the bell rang.
A stranger leaves a crate on the quay at the turn of the tide.
Maren sets the crate on her table and lifts the lid.
Inside lies a log with four pages torn from its back.
She reads the first page twice and finds her own name.
The harbourmaster\u2019s chair is empty and the fire is out.
She walks the length of the quay and counts the boats.
One berth is empty, and its rope is still wet.
She takes the rope and smells tar, salt and lamp oil.
A gull drops a fish on the stones and does not come back.
By the third bell the wind has turned to the north.
She writes the berth\u2019s number on the palm of her hand.
The customs house keeps a list of every boat that left.
The list for that night is written in another hand.
She copies the names and folds the page into her coat.
On the way home she passes the door of the sailmaker.
The sailmaker is mending a net and will not look up.
He says the log was found and thrown back into the water.
Maren asks who found it, and he says he does not know.
She leaves him the fish and walks back to the harbour.
The crate in the water was tied with a knot she knows.
Her husband tied that knot the winter they were married.
She takes the crate home and opens the hidden drawer.
Inside are the four pages, folded small and dry.
Each page carries a course and a time, and one name.
The name is the harbourmaster\u2019s, written in his hand.
The course runs past the point and into the shallows.
No boat draws that little water this side of the harbour.
She reads the last line twice and then reads it again.
The last line says the lamps were moved that night.
She takes the pages to the light and reads them again.
The tide that night ran against the wind and the moon.
Any boat on that course would have struck the rocks.
Her husband\u2019s boat was the only one out of the harbour.
The harbourmaster kept the lights, and he moved them.
Maren folds the pages into her coat and takes the lamp.
She rows out before first light with the chart under a stone.
The bell buoy rings, and there is no hand on the rope.
She ties the knot her husband taught her and lets it down.
The water takes the crate, and the harbour keeps its dead.`;

const aGuidedBeatSaying = (sentence: string): PieceView => ({
  ...aGuidedBeat,
  facets: aGuidedBeat.facets.map((facet) => ({ ...facet, text: sentence })),
});

const holdingALongPage = (paragraph: string, page: string): PieceView => ({
  ...holding(theText, paragraph),
  longFacets: [
    { id: 'paragraph', label: theParagraph, text: paragraph },
    { id: 'page', label: thePage, text: page },
  ],
});

describe('the panel mounted alone', () => {
  it('draws the piece it was opened on, under its name', async () => {
    mountThePanel();
    const panel = thePanelOn('Beat 2');

    await expect.element(panel.name).toHaveTextContent('Beat 2');
    await expect.element(panel.field(theSentence)).toHaveValue('');
    await expect.element(panel.field(theParagraph)).toHaveValue('');
  });

  it('moves the caret inside a field with the arrow keys, and leaves the focus in it', async () => {
    mountThePanel(holding('', theText));
    const field = thePanelOn('Beat 2').field(theParagraph);

    await writer.putsTheFocusIn(theParagraph);
    await writer.presses('ArrowLeft');

    expect(caretOf(field)).toBe(theText.length - 1);
    await expect.element(field).toHaveFocus();
  });

  it('tabs from the sentence to the paragraph', async () => {
    mountThePanel();
    const panel = thePanelOn('Beat 2');

    await writer.putsTheFocusIn(theSentence);
    await writer.tabsForward();

    await expect.element(panel.field(theParagraph)).toHaveFocus();
  });

  it('tabs from the paragraph to the page', async () => {
    mountThePanel();
    const panel = thePanelOn('Beat 2');

    await writer.putsTheFocusIn(theParagraph);
    await writer.tabsForward();

    await expect.element(panel.field(thePage)).toHaveFocus();
  });

  it('elaborates the facet it was typed into, with the text typed', async () => {
    const typed: string[] = [];
    mountThePanel(theBeat, {
      elaborate: (pieceId, facetId, text) => {
        typed.push(`${pieceId} ${facetId} ${text}`);
        return Promise.resolve();
      },
    });

    await writer.putsTheFocusIn(theParagraph);
    await writer.presses('m');
    await writer.presses('a');

    expect(typed).toEqual(['beat-2 paragraph m', 'beat-2 paragraph ma']);
  });

  it('grows the paragraph field as the writer types into it', async () => {
    mountThePanel();
    const field = thePanelOn('Beat 2').field(theParagraph);
    const empty = heightOf(field.element());

    await writer.putsTheFocusIn(theParagraph);
    await writer.typesKeyByKey(longParagraph);

    await expect.element(field).toHaveValue(longParagraph);
    expect(heightOf(field.element())).toBeGreaterThan(empty);
  });

  it('shows the text the app sets in a field, without saving it again', async () => {
    const typed: string[] = [];
    const panel = mountThePanel(holding('', theText), {
      elaborate: (_piece, _facet, text) => {
        typed.push(text);
        return Promise.resolve();
      },
    });
    const field = thePanelOn('Beat 2').field(theParagraph);

    await writer.putsTheFocusIn(theParagraph);

    theAppSetsAField(panel, 'paragraph', theText);

    await expect.element(field).toHaveValue(theText);
    expect(typed).toEqual([]);

    theAppSetsAField(panel, 'paragraph', `${theText} alone`);

    await expect.element(field).toHaveValue(`${theText} alone`);
    expect(typed).toEqual([]);
  });

  it('takes the focus into the one-sentence summary while it holds no text', async () => {
    mountThePanel();

    await expect.element(thePanelOn('Beat 2').field(theSentence)).toHaveFocus();
  });

  it('takes the focus into the paragraph once the one-sentence summary holds text', async () => {
    mountThePanel(holding(theText, ''));

    await expect.element(thePanelOn('Beat 2').field(theParagraph)).toHaveFocus();
  });

  it('takes the focus into the page once the sentence and the paragraph hold text', async () => {
    const filled = holding(theText, theText);
    mountThePanel({
      ...filled,
      longFacets: [...filled.longFacets, { id: 'page', label: thePage, text: '' }],
    });

    await expect.element(thePanelOn('Beat 2').field(thePage)).toHaveFocus();
  });

  it('takes the focus into the last field when both hold text', async () => {
    mountThePanel(holding(theText, longParagraph));

    await expect.element(thePanelOn('Beat 2').field(theParagraph)).toHaveFocus();
  });

  it('says what a field asks for while the focus is in it, and in no other field', async () => {
    mountThePanel(aGuidedBeat);
    const { guidance } = thePanelOn('Beat 2');

    await writer.putsTheFocusIn(theSentence);

    await expect.element(guidance('Say it in a line.')).toBeVisible();
    await expect.element(guidance('Say it in a page.')).not.toBeVisible();

    await writer.putsTheFocusIn(thePage);

    await expect.element(guidance('Say it in a line.')).not.toBeVisible();
    await expect.element(guidance('Say it in a page.')).toBeVisible();

    await writer.putsTheFocusOnClose();

    await expect.element(guidance('Say it in a page.')).not.toBeVisible();
  });

  it('describes each field by what it asks for, with the focus in it or not', async () => {
    mountThePanel(aGuidedBeat);
    const { field } = thePanelOn('Beat 2');

    await writer.putsTheFocusIn(theSentence);

    await expect.element(field(theSentence)).toHaveAccessibleDescription('Say it in a line.');
    await expect.element(field(thePage)).toHaveAccessibleDescription('Say it in a page.');
  });

  it('draws no line for a field that does not say what it asks for', async () => {
    mountThePanel(aGuidedBeat);
    const { everyGuidance, field } = thePanelOn('Beat 2');

    expect(everyGuidance.elements().map((line) => line.textContent.trim())).toEqual([
      'Say it in a line.',
      'Say it in a page.',
    ]);
    await expect.element(field(theParagraph)).not.toHaveAttribute('aria-describedby');
  });

  it('leaves room between what a field asks for and the outline of its focus', async () => {
    mountThePanel(aGuidedBeat);
    const { field, guidance } = thePanelOn('Beat 2');
    await writer.putsTheFocusIn(theSentence);
    await settled();

    await expect.element(field(theSentence)).toHaveStyle({ outlineStyle: 'solid' });
    expect(roomBetween(guidance('Say it in a line.'), field(theSentence))).toBeGreaterThanOrEqual(
      4,
    );
  });

  it('hides what the fields ask for while help is hidden, and keeps it hidden when the panel is opened again', async () => {
    const panel = mountThePanel(aGuidedBeat);
    const { guidance, field } = thePanelOn('Beat 2');
    await writer.putsTheFocusIn(theSentence);

    theAppShowsHelp(panel, false);

    await expect.element(guidance('Say it in a line.')).not.toBeVisible();
    await expect.element(field(theSentence)).not.toHaveAttribute('aria-describedby');
    await expect.element(field(thePage)).not.toHaveAttribute('aria-describedby');

    theAppOpensThePanelAgain(panel, aGuidedBeat);
    await writer.putsTheFocusIn(thePage);

    await expect.element(guidance('Say it in a page.')).not.toBeVisible();
    await expect.element(field(thePage)).not.toHaveAttribute('aria-describedby');
  });

  it('says what the field with the focus asks for as soon as help is shown again', async () => {
    const panel = mountThePanel(aGuidedBeat);
    const { guidance, field } = thePanelOn('Beat 2');
    theAppShowsHelp(panel, false);
    await writer.putsTheFocusIn(theSentence);

    theAppShowsHelp(panel, true);

    await expect.element(guidance('Say it in a line.')).toBeVisible();
    await expect.element(field(theSentence)).toHaveAccessibleDescription('Say it in a line.');
    await expect.element(guidance('Say it in a page.')).not.toBeVisible();
    await expect.element(field(thePage)).toHaveAccessibleDescription('Say it in a page.');
    await expect.element(field(theParagraph)).not.toHaveAttribute('aria-describedby');
  });

  it('fills the panel to its foot with the last field while its line shows', async () => {
    mountThePanel(aGuidedBeat);
    await settled();
    const { panel, field, guidance } = thePanelOn('Beat 2');
    const theGapBelow = 16;

    await writer.putsTheFocusIn(thePage);

    await expect.element(guidance('Say it in a page.')).toBeVisible();
    expect(bottomOf(field(thePage).element())).toBeCloseTo(
      bottomOf(panel.element()) - theGapBelow,
      0,
    );
    expect(scrollHeightOf(panel.element())).toBeLessThanOrEqual(
      heightOf(panel.element()) + onePixelOfRounding,
    );
  });

  it.each([
    { choice: 'mine', chosen: (as: PanelWriter) => as.choosesToKeepMine() },
    { choice: 'file', chosen: (as: PanelWriter) => as.choosesToUseTheFile() },
  ])(
    'takes "$choice" for the changed file on one press, with the panel scrolled to its end and the focus in a field that says what it asks for',
    async ({ choice, chosen }) => {
      const { innerWidth, innerHeight } = window;
      await theViewport(innerWidth, 800);
      try {
        const chosenThe: string[] = [];
        const panel = mountThePanel(aGuidedBeat, {
          choose: (_pieceId, which) => {
            chosenThe.push(which);
            return Promise.resolve('Beat 2 (from the folder).md');
          },
        });
        theAppShowsAChangedFile(panel);
        await writer.putsTheFocusIn(thePage);
        await writer.scrollsToTheEnd();

        await chosen(writer);

        expect(chosenThe).toEqual([choice]);
      } finally {
        await theViewport(innerWidth, innerHeight);
      }
    },
  );

  it('keeps the caret on the line pressed when the pointer moves a pixel before its release, in a field above the one with the focus', async () => {
    const timer = aFakeTimer();
    mountThePanel(aGuidedBeatSaying('one\ntwo\nthree\nfour'), { timer });
    await settled();
    const { panel, field, guidance } = thePanelOn('Beat 2');
    const sentence = field(theSentence);
    await writer.putsTheFocusIn(thePage);

    await writer.dragsFromTheField(
      theSentence,
      pressedAndMoved(
        sentence,
        { x: 10, y: 2.5 * lineHeightOf(sentence.element()) },
        { x: 0, y: 1 },
        panel,
      ),
    );

    timer.advance(longerThanADoubleClick);

    await expect.element(sentence).toHaveFocus();
    expect(selectedIn(sentence)).toBe('');
    expect(caretOf(sentence)).toBe(8);
    await expect.element(guidance('Say it in a line.')).toBeVisible();
    await expect.element(guidance('Say it in a page.')).not.toBeVisible();
  });

  it('says what the field asks for that selected text was dragged into, and no longer what the field it came from asks for', async () => {
    mountThePanel(aGuidedBeatSaying(longParagraph));
    await settled();
    const { field, guidance } = thePanelOn('Beat 2');

    await writer.dragsTheTextOf(theSentence, thePage);

    await expect.element(field(thePage)).toHaveFocus();
    await expect.element(guidance('Say it in a page.')).toBeVisible();
    await expect.element(guidance('Say it in a line.')).not.toBeVisible();
  });

  it('stops saying what a field asks for once its text was dragged into a field outside the panel', async () => {
    mountThePanel(aGuidedBeatSaying(longParagraph));
    placeAFieldBesideThePanel('');
    await settled();
    const { guidance } = thePanelOn('Beat 2');

    await writer.dragsTheTextOf(theSentence, theFieldBesideThePanel);

    await expect.element(theFieldOutsideThePanel(theFieldBesideThePanel)).toHaveFocus();
    await expect.element(guidance('Say it in a line.')).not.toBeVisible();
  });

  it('says what the field asks for that text from outside the panel was dragged into', async () => {
    mountThePanel(aGuidedBeat);
    placeAFieldBesideThePanel(longParagraph);
    await settled();
    const { field, guidance } = thePanelOn('Beat 2');

    await writer.dragsTheTextOf(theFieldBesideThePanel, thePage);

    await expect.element(field(thePage)).toHaveFocus();
    await expect.element(guidance('Say it in a page.')).toBeVisible();
  });

  it('says what the field pressed asks for once the pointer is released outside the panel', async () => {
    const timer = aFakeTimer();
    mountThePanel(aGuidedBeat, { timer });
    placeTheGraphBesideThePanel();
    await settled();
    const { guidance } = thePanelOn('Beat 2');
    await writer.putsTheFocusIn(thePage);

    await writer.dragsOutOfThePanelFrom(theSentence, theGraphBesideThePanel);

    timer.advance(longerThanADoubleClick);

    await expect.element(guidance('Say it in a line.')).toBeVisible();
    await expect.element(guidance('Say it in a page.')).not.toBeVisible();
  });

  it('selects the text of the changed file that the writer drags over, with the panel scrolled to its end', async () => {
    const { innerWidth, innerHeight } = window;
    await theViewport(innerWidth, 800);
    try {
      const timer = aFakeTimer();
      theAppShowsAChangedFile(mountThePanel(aGuidedBeat, { timer }));
      await settled();
      const { panel, changedFile, guidance } = thePanelOn('Beat 2');
      await writer.putsTheFocusIn(thePage);
      await writer.scrollsToTheEnd();
      const lineHeight = lineHeightOf(changedFile.fileText.element());

      await writer.dragsFromTheFileText(
        pressedAndMoved(
          changedFile.fileText,
          { x: 9, y: 6.5 * lineHeight },
          { x: 300, y: 0 },
          panel,
        ),
      );

      expect(selectedOnThePage()).toBe('## One-sentence summary');
      timer.advance(longerThanADoubleClick);
      await expect.element(guidance('Say it in a page.')).not.toBeVisible();
    } finally {
      await theViewport(innerWidth, innerHeight);
    }
  });

  it('stands 560 px wide open, and takes no width at all when it is closed', async () => {
    const panel = mountThePanel();
    await settled();
    const page = thePanelOn('Beat 2');

    expect(widthOf(page.panel.element())).toBe(560);

    theAppClosesThePanel(panel);
    await settled();

    expect(widthOf(page.panel.element())).toBe(0);
    await expect.element(page.panel).toHaveStyle({ display: 'none' });
  });

  it('calls back to the graph when Close is pressed', async () => {
    let closed = 0;
    mountThePanel(theBeat, {
      close: () => {
        closed += 1;
      },
    });

    await writer.closesThePanel();

    expect(closed).toBe(1);
  });

  it('closes when Esc is pressed in the panel', async () => {
    const close = vi.fn();
    mountThePanel(theBeat, { close });

    await writer.putsTheFocusIn(theSentence);
    await writer.presses('Esc');

    expect(close).toHaveBeenCalledOnce();
  });

  it('stops a key pressed in the panel from reaching a listener on the document', async () => {
    mountThePanel();
    const page = keysHeardOnThePage();

    await writer.putsTheFocusIn(theSentence);
    try {
      await writer.presses('ArrowRight');
    } finally {
      page.stop();
    }

    expect(page.keys).toEqual([]);
  });

  it('keeps the name and Close in the viewport under a long paragraph and a long page', async () => {
    mountThePanel(holdingALongPage(aParagraphOfTwelveLines, aPageOfFortySentences));
    await settled();
    const panel = thePanelOn('Beat 2');

    await expect.element(panel.name).toBeInViewport({ ratio: 1 });
    await expect.element(panel.actions.close).toBeInViewport({ ratio: 1 });
  });

  it('scrolls a long page inside its own field, leaving the panel unscrolled', async () => {
    mountThePanel(holdingALongPage(aParagraphOfTwelveLines, aPageOfFortySentences));
    await settled();
    const panel = thePanelOn('Beat 2');

    const thePageField = panel.field(thePage);
    expect(scrollHeightOf(thePageField.element())).toBeGreaterThan(
      heightOf(thePageField.element()),
    );
    expect(scrollHeightOf(panel.panel.element())).toBeLessThanOrEqual(
      heightOf(panel.panel.element()) + 1,
    );
  });

  it('caps the paragraph field at six lines of text and scrolls it inside itself', async () => {
    mountThePanel(holdingALongPage(aParagraphOfTwelveLines, ''));
    await settled();
    const paragraph = thePanelOn('Beat 2').field(theParagraph);
    const sixLines = theMostLinesTheParagraphShows * lineHeightOf(paragraph.element());

    expect(textHeightOf(paragraph.element())).toBeLessThanOrEqual(sixLines + onePixelOfRounding);
    expect(textHeightOf(paragraph.element())).toBeGreaterThanOrEqual(sixLines - onePixelOfRounding);
    expect(scrollHeightOf(paragraph.element())).toBeGreaterThan(heightOf(paragraph.element()));
  });

  it('lets the writer reach the end of a long page in a short window, with the name and Close still in view', async () => {
    const { innerWidth, innerHeight } = window;
    await theViewport(innerWidth, 420);
    try {
      mountThePanel(holdingALongPage(aParagraphOfTwelveLines, aPageOfFortySentences));
      await settled();
      const panel = thePanelOn('Beat 2');

      expect(scrollHeightOf(panel.panel.element())).toBeGreaterThan(
        heightOf(panel.panel.element()),
      );
      expect(writerCanScroll(panel.panel.element())).toBe(true);
      scrollTo(panel.panel, 0);
      await expect.element(panel.field(thePage)).not.toBeInViewport({ ratio: 1 });

      await writer.scrollsToTheEnd();

      const thePageField = panel.field(thePage);
      expect(textHeightOf(thePageField.element())).toBeGreaterThanOrEqual(
        theLeastLinesThePageShows * lineHeightOf(thePageField.element()) - onePixelOfRounding,
      );
      await expect.element(thePageField).toBeInViewport({ ratio: 1 });
      await expect.element(panel.name).toBeInViewport({ ratio: 1 });
      await expect.element(panel.actions.close).toBeInViewport({ ratio: 1 });
    } finally {
      await theViewport(innerWidth, innerHeight);
    }
  });

  it('scrolls a field the keyboard reaches out from under the header', async () => {
    const { innerWidth, innerHeight } = window;
    await theViewport(innerWidth, 420);
    try {
      mountThePanel(holdingALongPage(aParagraphOfTwelveLines, aPageOfFortySentences));
      await settled();
      const panel = thePanelOn('Beat 2');
      const theSummary = panel.field(theSentence);

      focusWithoutScrolling(panel.field(theParagraph));
      scrollTo(panel.panel, 100);
      expect(whatCoversTheTopOf(theSummary)).not.toBe(theSummary.element());

      await writer.tabsBackward();

      await expect.element(theSummary).toHaveFocus();
      expect(whatCoversTheTopOf(theSummary)).toBe(theSummary.element());
    } finally {
      await theViewport(innerWidth, innerHeight);
    }
  });

  it('keeps the caret at the end of a long page in the viewport while typing', async () => {
    mountThePanel(holdingALongPage(aParagraphOfTwelveLines, aPageOfFortySentences));
    await settled();
    const thePageField = thePanelOn('Beat 2').field(thePage);

    await writer.putsTheFocusIn(thePage);
    expect(caretOf(thePageField)).toBe(aPageOfFortySentences.length);
    await writer.presses(' ');

    await expect.element(thePageField).toBeInViewport({ ratio: 1 });
    expect(bottomOfTheTextIn(thePageField)).toBeLessThanOrEqual(window.innerHeight);
  });
});

describe('a field pressed while the focus is in another', () => {
  const { panel: thePanel, field, guidance, label } = thePanelOn('Beat 2');
  const theLine = guidance('Say it in a line.');
  const thePageLine = guidance('Say it in a page.');
  const placesOf = (): readonly number[] =>
    [theSentence, theParagraph, thePage].map((label) => topOf(field(label).element()));
  const twoLines = 'Maren rows out\nThe bell rings';
  const onTheWordRows = { x: 75, y: 14 };

  const withTheFocusInThePage = async (): Promise<{
    readonly timer: FakeTimer;
    readonly panel: Panel;
  }> => {
    await commands.emulateReducedMotion('reduce');
    const timer = aFakeTimer();
    const panel = mountThePanel(aGuidedBeatSaying(twoLines), { timer });
    await writer.putsTheFocusIn(thePage);
    return { timer, panel };
  };

  afterEach(async () => {
    await commands.emulateReducedMotion('no-preference');
  });

  it.each([
    {
      clicks: 'double-clicked',
      what: 'word',
      click: () => writer.doubleClicksIn(theSentence, onTheWordRows),
      selected: 'rows',
    },
    {
      clicks: 'triple-clicked',
      what: 'line of text',
      click: () => writer.tripleClicksIn(theSentence, onTheWordRows),
      selected: 'Maren rows out',
    },
  ])('selects the $what $clicks, and then says what the field asks for', async (one) => {
    const { timer } = await withTheFocusInThePage();

    await one.click();

    await expect.element(field(theSentence)).toHaveFocus();
    expect(selectedIn(field(theSentence)).trim()).toBe(one.selected);

    timer.advance(longerThanADoubleClick);

    await expect.element(theLine).toBeVisible();
    await expect.element(thePageLine).not.toBeVisible();
    expect(selectedIn(field(theSentence)).trim()).toBe(one.selected);
  });

  it('keeps every field where it is until the time for a second click has passed', async () => {
    const { timer } = await withTheFocusInThePage();
    const places = placesOf();

    await writer.clicksIn(theSentence);
    timer.advance(longerThanADoubleClick - 1);

    expect(placesOf()).toEqual(places);
    await expect.element(theLine).not.toBeVisible();

    timer.advance(1);

    await expect.element(theLine).toBeVisible();
    await expect.element(thePageLine).not.toBeVisible();
  });

  it('waits again from the release of another press, however long that press is held', async () => {
    const { timer } = await withTheFocusInThePage();
    const places = placesOf();
    await writer.clicksIn(theSentence);
    let placesWhileHeld: readonly number[] = [];
    onTheNextPress(() => {
      timer.advance(longerThanADoubleClick);
      placesWhileHeld = placesOf();
    });

    await writer.clicksIn(theSentence);

    expect(placesWhileHeld).toEqual(places);
    timer.advance(longerThanADoubleClick - 1);
    expect(placesOf()).toEqual(places);
    timer.advance(1);
    await expect.element(theLine).toBeVisible();
  });

  it('says what the field clicked asks for when a right press just after the click is let go outside the panel', async () => {
    const { timer } = await withTheFocusInThePage();
    placeTheGraphBesideThePanel();
    await settled();
    await writer.clicksIn(theSentence);

    await writer.rightPressesInAndLetsGoOver(theSentence, theGraphBesideThePanel);

    timer.advance(longerThanADoubleClick);
    await expect.element(theLine).toBeVisible();
    await expect.element(thePageLine).not.toBeVisible();
  });

  it('says what the field right-pressed asks for when the press is let go outside the panel, with no click before it', async () => {
    const { timer } = await withTheFocusInThePage();
    placeTheGraphBesideThePanel();
    await settled();

    await writer.rightPressesInAndLetsGoOver(theSentence, theGraphBesideThePanel);

    timer.advance(longerThanADoubleClick);
    await expect.element(field(theSentence)).toHaveFocus();
    await expect.element(theLine).toBeVisible();
    await expect.element(thePageLine).not.toBeVisible();
  });

  it.runIf(inject('menuOpensOnTheRelease'))(
    'opens the menu after the right button is let go, in the browser set to open it on the release',
    async () => {
      await withTheFocusInThePage();
      placeTheGraphBesideThePanel();
      await settled();
      const { seen, stop } = releasesAndMenusSeenOnThePage();

      try {
        await writer.rightPressesInAndLetsGoOver(theSentence, theGraphBesideThePanel);

        await expect.poll(() => seen).toEqual(['pointerup', 'contextmenu']);
      } finally {
        stop();
      }
    },
  );

  it('says what the field pressed asks for when the press opens a menu and its release never reaches the page', async () => {
    const { timer } = await withTheFocusInThePage();
    theNextReleaseIsLostToAMenu();

    await writer.clicksIn(theSentence);

    timer.advance(longerThanADoubleClick);
    await expect.element(field(theSentence)).toHaveFocus();
    await expect.element(theLine).toBeVisible();
    await expect.element(thePageLine).not.toBeVisible();
  });

  it('selects the text dragged over, and then says what the field asks for', async () => {
    const { timer } = await withTheFocusInThePage();

    await writer.dragsFromTheField(
      theSentence,
      pressedAndMoved(field(theSentence), { x: 9, y: 14 }, { x: 300, y: 0 }, thePanel),
    );

    expect(selectedIn(field(theSentence))).toBe('Maren rows out');
    timer.advance(longerThanADoubleClick);
    await expect.element(theLine).toBeVisible();
    expect(selectedIn(field(theSentence))).toBe('Maren rows out');
  });

  it('selects the word double-clicked in the label of a field', async () => {
    await withTheFocusInThePage();
    await writer.putsTheFocusIn(theSentence);

    await writer.doubleClicksInThePanel(theMiddleOf(label(thePage), thePanel));

    expect(selectedOnThePage().trim()).toBe(thePage);
  });

  it('says what the field asks for whose label was clicked, once the time for a second click has passed', async () => {
    const { timer } = await withTheFocusInThePage();
    await writer.putsTheFocusIn(theSentence);
    const places = placesOf();

    await writer.clicksInThePanel(theMiddleOf(label(thePage), thePanel));

    await expect.element(field(thePage)).toHaveFocus();
    expect(placesOf()).toEqual(places);
    timer.advance(longerThanADoubleClick);
    await expect.element(thePageLine).toBeVisible();
    await expect.element(theLine).not.toBeVisible();
  });

  it('says what a field asks for at once when the keyboard moves the focus to it just after a click', async () => {
    await withTheFocusInThePage();
    await writer.clicksIn(theParagraph);

    await writer.tabsBackward();

    await expect.element(field(theSentence)).toHaveFocus();
    await expect.element(theLine).toBeVisible();
    await expect.element(thePageLine).not.toBeVisible();
  });

  it('waits for nothing once the writer has left the project', async () => {
    const { timer, panel } = await withTheFocusInThePage();
    await writer.clicksIn(theSentence);

    theAppLeavesTheProject(panel);

    expect(timer.fire()).toBe(false);
  });
});

describe('the motion of what the fields ask for', () => {
  const { field, guidance } = thePanelOn('Beat 2');
  const placesOf = (): readonly number[] =>
    [theSentence, theParagraph, thePage].map((label) => topOf(field(label).element()));
  const farthestApart = (some: readonly number[], others: readonly number[]): number =>
    Math.max(...some.map((top, at) => Math.abs(top - others[at]!)));

  const showing = async (panel: Panel): Promise<void> => theAppShowsHelp(panel, true);
  const hiding = async (panel: Panel): Promise<void> => theAppShowsHelp(panel, false);
  const changes = [
    {
      what: 'the focus moves to a field below',
      before: () => writer.putsTheFocusIn(theSentence),
      change: () => writer.putsTheFocusIn(thePage),
      back: () => writer.putsTheFocusIn(theSentence),
    },
    {
      what: 'the focus moves to a field above',
      before: () => writer.putsTheFocusIn(thePage),
      change: () => writer.putsTheFocusIn(theSentence),
      back: () => writer.putsTheFocusIn(thePage),
    },
    {
      what: 'help is hidden',
      before: () => writer.putsTheFocusIn(theSentence),
      change: hiding,
      back: showing,
    },
    {
      what: 'help is shown',
      before: async (panel: Panel) => {
        await writer.putsTheFocusIn(theSentence);
        await hiding(panel);
      },
      change: showing,
      back: hiding,
    },
  ];

  const atRestBeforeTheChange = async (before: (panel: Panel) => Promise<void>): Promise<Panel> => {
    const panel = mountThePanel(aGuidedBeat);
    await before(panel);
    await settled();
    return panel;
  };

  it('moves nothing but the panel itself as it opens', async () => {
    mountThePanel(aGuidedBeat);

    expect(moving().filter((animation) => !(animation instanceof CSSTransition))).toEqual([]);
    await expect.element(guidance('Say it in a line.')).toBeVisible();
  });

  it.each(changes)('eases the fields to their new places when $what', async (one) => {
    const panel = await atRestBeforeTheChange(one.before);
    const from = placesOf();

    await one.change(panel);

    const eased = moving().map((animation) => animation.effect!.getComputedTiming());
    expect(eased.length).toBeGreaterThan(0);
    for (const { duration, easing } of eased) {
      expect(duration).toBeGreaterThanOrEqual(200);
      expect(duration).toBeLessThanOrEqual(300);
      expect(easesOut(easing)).toBe(true);
    }
    holdNewMovesAtTheirStart();
    expect(farthestApart(from, placesOf())).toBeLessThan(1);

    bringMovesToTheirLastMoment();
    const arriving = placesOf();
    finishMoves();
    await settled();

    expect(farthestApart(from, placesOf())).toBeGreaterThan(20);
    expect(farthestApart(arriving, placesOf())).toBeLessThan(1);
  });

  it.each(changes)(
    'eases the fields back from where they have got to when the writer changes their mind just after $what',
    async (one) => {
      const panel = await atRestBeforeTheChange(one.before);
      const from = placesOf();
      await one.change(panel);
      await partWay();
      holdMoves();
      const partWayThere = placesOf();
      expect(farthestApart(from, partWayThere)).toBeGreaterThan(1);

      await one.back(panel);

      expect(holdNewMovesAtTheirStart()).toBeGreaterThan(0);
      expect(farthestApart(partWayThere, placesOf())).toBeLessThan(1);
      finishMoves();
      await settled();
      expect(farthestApart(from, placesOf())).toBeLessThan(1);
    },
  );

  it('lets a move run on when what it leads to is asked for again', async () => {
    const panel = await atRestBeforeTheChange(() => writer.putsTheFocusIn(theSentence));
    await hiding(panel);
    const started = moving();
    expect(started.length).toBeGreaterThan(0);

    await hiding(panel);

    expect(moving()).toEqual(started);
    expect(moving().every((animation, at) => animation === started[at])).toBe(true);
  });

  it('fades the line out before it is gone', async () => {
    const panel = await atRestBeforeTheChange(() => writer.putsTheFocusIn(theSentence));
    const line = guidance('Say it in a line.');

    await hiding(panel);

    expect(holdNewMovesAtTheirStart()).toBeGreaterThan(0);
    await expect.element(line).toHaveStyle({ opacity: '1' });
    bringMovesToTheirLastMoment();
    expect(Number(getComputedStyle(line.element()).opacity)).toBeLessThan(0.1);

    finishMoves();

    await expect.element(line).not.toBeVisible();
  });

  describe('under reduced motion', () => {
    afterEach(async () => {
      await commands.emulateReducedMotion('no-preference');
    });

    it.each(changes)('moves nothing when $what', async (one) => {
      await commands.emulateReducedMotion('reduce');
      const panel = await atRestBeforeTheChange(one.before);
      const from = placesOf();

      await one.change(panel);

      expect(moving()).toEqual([]);
      expect(farthestApart(from, placesOf())).toBeGreaterThan(20);
    });
  });
});
