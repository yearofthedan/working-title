import { afterEach, describe, expect, it } from 'vite-plus/test';
import { commands } from 'vite-plus/test/browser';
import { settled } from '../../test-helpers/drivers/driver';
import { easesOut } from './test-helpers/frames';
import { laidOut } from '../../test-helpers/staging/graph-page';
import { playScenarioFiles } from './test-helpers/scenario-entry';
import { aProject, beat, scene, story } from '../../test-helpers/seed/seed';
import { vitestBrowserDriver } from '../test-helpers/vitest-browser.driver';
import { nameOf, theCard, timesDrawn } from './graph/card/card.page-object';
import { everyCard, theGraph } from './graph/graph.page-object';
import { thePanelOn } from './panel/panel.page-object';
import { type ProjectWriter } from './project.dsl';
import { theHeading } from './heading/heading.page-object';
import {
  projectOverAFolder,
  projectScenarioSteps,
  projectWith,
  type OverAFolder,
  comparesTheFirstChange,
  theChangesReported,
} from './project.harness';
import type { FakeFolder } from '../../test-helpers/folders/fake-folder';
import {
  bottomOf,
  boxOf,
  caretOf,
  expectVisuallyHidden,
  expectVisuallyShown,
  heightOf,
  topOf,
  widthOf,
} from './test-helpers/measures';
import { moving } from '../test-helpers/staging';
import { narrowThePane } from './test-helpers/staging';
import { holdingSaves } from './test-helpers/seed';

const theStory = "A widow hunts the man who sank her husband's ship";

const boxes = (): readonly string[] => everyCard().map((card) => `${nameOf(card)} ${boxOf(card)}`);

describe('the writer’s words reach the application', () => {
  it('tells the application about every keystroke as it is typed', async () => {
    const { stage, store, writer } = projectWith(aProject(story()));
    await stage.fresh();

    await writer.types('A wid', { piece: 'The story', facet: 'One-sentence summary' });
    expect(JSON.stringify(await store.load())).toContain('A wid');

    await writer.types(theStory, { piece: 'The story', facet: 'One-sentence summary' });
    expect(JSON.stringify(await store.load())).toContain(theStory);
  });

  it("draws the sentence on the current piece's card once", async () => {
    const { stage, writer } = projectWith(aProject(story()));
    await stage.fresh();
    await writer.types(theStory, { piece: 'The story', facet: 'One-sentence summary' });

    expect(timesDrawn(theCard('The story').card.element(), theStory)).toBe(1);
  });
});

describe('what the project keeps', () => {
  it('keeps the text and the caret when a save is slow', async () => {
    const store = holdingSaves(aProject(story(beat())));
    const { stage, writer } = projectWith(aProject(story(beat())), 1440, store);
    await stage.fresh();
    await writer.opensBeside('Beat 1');
    await settled();
    const paragraph = thePanelOn('Beat 1').field('Paragraph');

    await writer.putsTheFocusIn('Paragraph');
    await writer.typesKeyByKey('ab');
    await writer.presses('ArrowLeft');
    await writer.typesKeyByKey('X');

    store.release();

    await expect.element(paragraph).toHaveValue('aXb');
    await settled();
    expect(caretOf(paragraph)).toBe(2);
  });
});

describe('the path in the heading', () => {
  it("leaves the cursor on the new current piece's card after a path click", async () => {
    const { stage, writer } = projectWith(aProject(story(beat())));
    await stage.fresh();
    await writer.clicks('Beat 1');
    await expect.element(theCard('Beat 1').card).toBeCurrent();
    await expect.element(theCard('Beat 1').card).toHaveFocus();

    await writer.clicksThePathTo('The story');

    await expect.element(theCard('The story').card).toBeCurrent();
    await expect.element(theCard('The story').card).toHaveFocus();
  });
});

describe('the arrow keys on the page', () => {
  it('moves to the next beat with nothing focused, right after the app opens and after clicking away', async () => {
    const { stage, writer } = projectWith(aProject(story(beat(), beat())));
    await stage.fresh();

    await writer.moves('↓');
    await writer.clicksAwayFromTheGraph();
    await writer.moves('→');

    await expect.element(theCard('Beat 2').card).toBeCurrent();
  });

  it('moves to the next beat with nothing focused after clicking a card and clicking away', async () => {
    const { stage, writer } = projectWith(aProject(story(beat(), beat(), beat())));
    await stage.fresh();

    await writer.clicks('Beat 2');
    await writer.clicksAwayFromTheGraph();
    await writer.moves('→');

    await expect.element(theCard('Beat 3').card).toBeCurrent();
  });

  it('moves a level down with the focus on a path button in the heading', async () => {
    const { stage, writer } = projectWith(aProject(story(beat(scene()))));
    await stage.fresh();
    await writer.clicks('Beat 1');
    await writer.presses('ArrowDown');
    await writer.clicksThePathTo('Beat 1');
    await writer.tabsBackward();
    await writer.tabsBackward();

    await writer.moves('↓');

    await expect.element(theCard('Scene 1').card).toBeCurrent();
  });

  it('leaves the current piece where it is with the focus in the panel', async () => {
    const { stage, writer } = projectWith(aProject(story(beat())));
    await stage.fresh();
    await writer.opensBeside('Beat 1');
    await settled();

    await writer.moves('→');

    await expect.element(theCard('Beat 1').card).toBeCurrent();
  });

  it('moves exactly one step with the focus on a card', async () => {
    const { stage, writer } = projectWith(aProject(story(beat(), beat())));
    await stage.fresh();
    await writer.clicks('Beat 1');

    await writer.moves('→');

    await expect.element(theCard('Beat 2').card).toBeCurrent();
  });
});

describe('opening a piece beside the graph', () => {
  it('puts the focus inside the panel when a beat opens beside the graph', async () => {
    const { stage, writer } = projectWith(aProject(story(beat())));
    await stage.fresh();

    await writer.opensBeside('Beat 1');

    await expect.element(thePanelOn('Beat 1').field('One-sentence summary')).toHaveFocus();
  });

  it('keeps the icon of the beat beside pressed, and unpressed once it is closed', async () => {
    const { stage, writer, sees } = projectWith(aProject(story(beat())));
    await stage.fresh();

    await writer.opensBeside('Beat 1');
    const icon = theCard('Beat 1').actions.openBeside;
    await expect.element(icon).toHaveAttribute('aria-pressed', 'true');

    await writer.closesThePanel();

    await expect.element(icon).toHaveAttribute('aria-pressed', 'false');
    await sees.noPanelIsOpen();
  });

  it('closes the panel when the lit icon is clicked again', async () => {
    const { stage, writer, sees } = projectWith(aProject(story(beat())));
    await stage.fresh();
    await writer.opensBeside('Beat 1');

    await writer.clicksOpenBesideOn('Beat 1');

    await sees.noPanelIsOpen();
  });

  it('waits for nothing in the panel once the writer has left the project', async () => {
    const { stage, writer, timer } = projectWith(aProject(story(beat())));
    await stage.fresh();
    await writer.opensBeside('Beat 1');
    await writer.typesBeside(theStory, { piece: 'Beat 1', facet: 'Paragraph' });

    await stage.reopen();

    expect(timer.fire()).toBe(false);
  });

  it('runs the panel the full height of the page, past the heading', async () => {
    const { stage, writer } = projectWith(aProject(story(beat())));
    await stage.fresh();
    await writer.opensBeside('Beat 1');
    await settled();

    const panel = thePanelOn('Beat 1').panel;
    const { banner } = theHeading();

    expect(topOf(panel.element())).toBe(0);
    expect(heightOf(panel.element())).toBe(window.innerHeight);
    expect(topOf(banner.element())).toBeGreaterThanOrEqual(topOf(panel.element()));
    expect(bottomOf(banner.element())).toBeLessThanOrEqual(bottomOf(panel.element()));
  });

  it('leaves the focus on the Close button when an arrow key is pressed there', async () => {
    const { stage, writer } = projectWith(aProject(story(beat())));
    await stage.fresh();
    await writer.opensBeside('Beat 1');
    await settled();
    await writer.putsTheFocusOnClose();

    await writer.presses('ArrowRight');

    await expect.element(thePanelOn('Beat 1').actions.close).toHaveFocus();
    await expect.element(theCard('Beat 1').card).toBeCurrent();
  });

  it('puts the focus back on the icon that opened it, on a beat that is now beside the current one', async () => {
    const { stage, writer } = projectWith(aProject(story(beat(), beat())));
    await stage.fresh();
    await writer.opensBeside('Beat 1');
    await settled();

    await writer.closesThePanel();

    await expect.element(theCard('Beat 1').actions.openBeside).toHaveFocus();

    await writer.opensBeside('Beat 1');
    await writer.clicks('Beat 2');
    await settled();

    await writer.closesThePanel();

    await expect.element(theCard('Beat 1').actions.openBeside).toHaveFocus();
  });

  it('brings the icon back into view with the focus when the panel closes on a card scrolled past', async () => {
    const lines = Array.from({ length: 40 }, (_, at) => `Line ${at + 1}`).join('\n');
    const { stage, writer } = projectWith(
      aProject({ ...story(), facets: { 'one-paragraph-summary': lines } }),
    );
    await stage.fresh();
    await writer.opensBeside('The story');
    await settled();
    await writer.scrollsToTheEndFrom('The story');
    const { openBeside } = theCard('The story').actions;
    const iconBottom = (): number => bottomOf(openBeside.element());
    await expect.poll(iconBottom).toBeLessThan(0);

    await writer.presses('Esc');

    await expect.element(openBeside).toHaveFocus();
    expect(topOf(openBeside.element())).toBeGreaterThan(topOf(theGraph().pane.element()));
  });

  it('closes the panel on Esc, putting the focus back on the icon', async () => {
    const { stage, writer, sees } = projectWith(aProject(story(beat())));
    await stage.fresh();
    await writer.opensBeside('Beat 1');
    await settled();
    await writer.putsTheFocusOnClose();

    await writer.presses('Esc');

    await sees.noPanelIsOpen();
    await expect.element(theCard('Beat 1').actions.openBeside).toHaveFocus();
  });

  it('shows the icon while the pointer is over the card or the focus is within it, on a sibling and on the story too', async () => {
    const { stage, writer } = projectWith(aProject(story(beat(), beat())));
    await stage.fresh();
    await writer.clicks('Beat 2');
    await settled();
    await writer.clicksAwayFromTheGraph();
    const icon = theCard('Beat 2').actions.openBeside;

    await writer.hovers('The story');
    await expectVisuallyHidden(icon);

    await writer.hovers('Beat 2');
    await expectVisuallyShown(icon);

    await writer.hovers('The story');
    await expectVisuallyHidden(icon);

    await writer.clicks('Beat 2');
    await writer.hovers('The story');
    await expectVisuallyShown(icon);

    await writer.hovers('Beat 1');
    await expectVisuallyShown(theCard('Beat 1').actions.openBeside);

    await writer.hovers('The story');
    await expectVisuallyShown(theCard('The story').actions.openBeside);
  });

  it('keeps a row faded when the current piece moves after the pointer has left the graph', async () => {
    const { stage, writer } = projectWith(
      aProject(story(beat(scene()), beat(), beat(), beat(), beat())),
    );
    await stage.fresh();
    await writer.clicks('Beat 1');
    await writer.hovers('Scene 1');

    await writer.clicksThePathTo('The story');
    await settled();

    await expect.element(theCard('The story').card).toBeCurrent();
    await expect.element(theCard('Beat 5').card).toHaveStyle({ opacity: '0.5' });
  });

  it('keeps a scene open beside the graph while the focus moves off it', async () => {
    const { stage, writer, sees } = projectWith(aProject(story(beat(scene()))));
    await stage.fresh();
    await writer.makesCurrent('Beat 1');
    await writer.opensBeside('Scene 1');
    await settled();

    await writer.makesCurrent('The story');
    await settled();

    await sees.panelIsOpenOn('Scene 1');
  });

  it('replaces the beat beside the graph when a scene opens', async () => {
    const { stage, writer, sees } = projectWith(aProject(story(beat(scene()))));
    await stage.fresh();
    await writer.makesCurrent('Beat 1');
    await writer.opensBeside('Beat 1');
    await settled();

    await writer.opensBeside('Scene 1');
    await settled();

    await sees.panelIsOpenOn('Scene 1');
    await expect.element(thePanelOn('Scene 1').field('Narrative')).toBeInTheDocument();
    await expect.element(thePanelOn('Scene 1').field('Page')).not.toBeInTheDocument();
  });

  it('replaces the scene beside the graph when a beat opens', async () => {
    const { stage, writer, sees } = projectWith(aProject(story(beat(scene()))));
    await stage.fresh();
    await writer.makesCurrent('Beat 1');
    await writer.opensBeside('Scene 1');
    await settled();

    await writer.clicksOpenBesideOn('Beat 1');
    await settled();

    await sees.panelIsOpenOn('Beat 1');
    await expect.element(thePanelOn('Beat 1').field('Page')).toBeInTheDocument();
    await expect.element(thePanelOn('Beat 1').field('Narrative')).not.toBeInTheDocument();
  });
});

const aChangedText = (folder: FakeFolder, key: string, heading: string, text: string): void => {
  const held = folder.files.get(key);
  if (held === undefined) throw new Error(`${key} has not been written`);
  folder.files.set(key, held.replace(`## ${heading}\n`, `## ${heading}\n${text}\n`));
};

const aProjectWithTwoBeats = (
  holdTheCopy?: (directory: string, stem: string, label: string) => Promise<void> | void,
): OverAFolder => projectOverAFolder(aProject(story(beat(), beat())), 1440, holdTheCopy);

const aHeldCopy = (): {
  readonly gate: () => Promise<void>;
  readonly release: () => void;
} => {
  const held = Promise.withResolvers<void>();
  return { gate: () => held.promise, release: () => held.resolve() };
};

const aPieceTyped = async (writer: ProjectWriter, piece: string, text: string): Promise<void> => {
  await writer.clicks(piece);
  await settled();
  await writer.types(text, { piece, facet: 'One-sentence summary' });
};

const theChoices: ReadonlyArray<{
  readonly what: string;
  readonly chosen: (as: ProjectWriter) => Promise<void>;
  readonly savedAs: string;
  readonly theOtherVersion: string;
}> = [
  {
    what: 'keeping mine',
    chosen: (as) => as.choosesToKeepMine(),
    savedAs: 'The other version is saved as “Beat 1 (from the folder).md”.',
    theOtherVersion: 'MINE ONE',
  },
  {
    what: 'using the file’s',
    chosen: (as) => as.choosesToUseTheFile(),
    savedAs: 'The other version is saved as “Beat 1 (from working-title).md”.',
    theOtherVersion: 'BURNS ONE',
  },
];

describe('a piece’s file changed outside the app', () => {
  it('reports the changed piece, and shows the file in the panel the card opens', async () => {
    const { stage, writer, folder, settle } = aProjectWithTwoBeats();
    await stage.fresh();
    await settle();
    aChangedText(folder, 'beat/Beat 1.md', 'One-sentence summary', 'Maren burns the log');

    await writer.types('Maren hides the log', { piece: 'Beat 1', facet: 'One-sentence summary' });
    await settle();

    await expect.poll(theChangesReported).toEqual(['Beat 1']);

    await writer.clicksOpenBesideOn('Beat 1');
    await settled();

    const block = thePanelOn('Beat 1').changedFile;
    await expect.element(block.fileText).toMatchTextContent('Maren burns the log');
    await expect.element(block.actions.keepMine).toBeInTheDocument();
    await expect.element(block.actions.useTheFiles).toBeInTheDocument();
  });

  it('names the next changed piece once the first has settled, keeping both versions', async () => {
    const { stage, writer, folder, settle } = aProjectWithTwoBeats();
    await stage.fresh();
    await settle();
    aChangedText(folder, 'beat/Beat 1.md', 'One-sentence summary', 'Maren burns the log');
    aChangedText(folder, 'beat/Beat 2.md', 'One-sentence summary', 'Hollis burns the log');
    await aPieceTyped(writer, 'Beat 1', 'Maren hides the log');
    await aPieceTyped(writer, 'Beat 2', 'Hollis hides the log');
    await settle();
    await writer.clicks('The story');
    await writer.clicks('Beat 1');
    await settled();

    await expect.poll(theChangesReported).toEqual(['Beat 1', 'Beat 2']);

    await writer.clicksOpenBesideOn('Beat 1');
    await settled();
    await writer.choosesToKeepMine();
    await expect
      .element(thePanelOn('Beat 1').changedFile.message)
      .toHaveTextContent('The other version is saved as “Beat 1 (from the folder).md”.');
    await settle();

    await expect.poll(theChangesReported).toEqual(['Beat 2']);
    expect(folder.files.get('beat/Beat 1.md')).toContain('Maren hides the log');
    expect(folder.files.get('beat/Beat 1 (from the folder).md')).toContain('Maren burns the log');
  });

  it('keeps the panel open, showing the file, when Compare is chosen on the open piece', async () => {
    const { stage, writer, folder, settle } = aProjectWithTwoBeats();
    await stage.fresh();
    await settle();
    aChangedText(folder, 'beat/Beat 1.md', 'One-sentence summary', 'Maren burns the log');
    await writer.types('Maren hides the log', { piece: 'Beat 1', facet: 'One-sentence summary' });
    await settle();
    await writer.clicksOpenBesideOn('Beat 1');
    await settled();

    comparesTheFirstChange();
    await settled();

    await expect.element(thePanelOn('Beat 1').panel).toBeVisible();
    await expect
      .element(thePanelOn('Beat 1').changedFile.fileText)
      .toMatchTextContent('Maren burns the log');
  });

  it('shows the file in a panel that was already open when the change was found', async () => {
    const { stage, writer, folder, settle } = aProjectWithTwoBeats();
    await stage.fresh();
    await settle();
    await writer.clicksOpenBesideOn('Beat 1');
    await settled();
    await expect.element(thePanelOn('Beat 1').changedFile.block).not.toBeInTheDocument();
    aChangedText(folder, 'beat/Beat 1.md', 'One-sentence summary', 'Maren burns the log');

    await writer.types('Maren hides the log', { piece: 'Beat 1', facet: 'One-sentence summary' });
    await settle();

    await expect
      .element(thePanelOn('Beat 1').changedFile.fileText)
      .toMatchTextContent('Maren burns the log');
  });

  it('shows a change the app found before the screen subscribed', async () => {
    const { stage, folder, settle } = aProjectWithTwoBeats();
    await stage.fresh();
    await settle();
    aChangedText(folder, 'beat/Beat 1.md', 'One-sentence summary', 'Maren burns the log');

    await stage.reopen();
    await settle();

    await expect.poll(theChangesReported).toEqual(['Beat 1']);
  });

  it('shows only the copy the other version was saved as, once the panel is opened again', async () => {
    const { stage, writer, folder, settle } = aProjectWithTwoBeats();
    await stage.fresh();
    await settle();
    aChangedText(folder, 'beat/Beat 1.md', 'One-sentence summary', 'Maren burns the log');
    await writer.types('Maren hides the log', { piece: 'Beat 1', facet: 'One-sentence summary' });
    await settle();
    await writer.clicksOpenBesideOn('Beat 1');
    await settled();

    await writer.choosesToKeepMine();
    await settle();
    await writer.closesThePanel();
    await settled();
    await writer.clicksOpenBesideOn('Beat 1');
    await settled();

    const block = thePanelOn('Beat 1').changedFile;
    await expect
      .element(block.message)
      .toHaveTextContent('The other version is saved as “Beat 1 (from the folder).md”.');
    expect(block.heading.elements()).toHaveLength(0);
    expect(block.fileText.elements()).toHaveLength(0);
    expect(block.actions.keepMine.elements()).toHaveLength(0);
  });

  it('shows the file’s text again where the piece’s file changes once more after a choice', async () => {
    const { stage, writer, folder, settle } = aProjectWithTwoBeats();
    await stage.fresh();
    await settle();
    aChangedText(folder, 'beat/Beat 1.md', 'One-sentence summary', 'Maren burns the log');
    await writer.types('Maren hides the log', { piece: 'Beat 1', facet: 'One-sentence summary' });
    await settle();
    await writer.clicksOpenBesideOn('Beat 1');
    await settled();

    await writer.choosesToKeepMine();
    await settle();

    aChangedText(folder, 'beat/Beat 1.md', 'One-sentence summary', 'Maren burns the oars');
    await writer.types('Maren hides the oars', { piece: 'Beat 1', facet: 'One-sentence summary' });
    await settle();

    await expect
      .element(thePanelOn('Beat 1').changedFile.fileText)
      .toMatchTextContent('Maren burns the oars');
  });

  it.each(theChoices)(
    'leaves the other piece’s text and focus alone while $what is carried out',
    async ({ chosen }) => {
      const copy = aHeldCopy();
      const { stage, writer, folder, settle } = aProjectWithTwoBeats(copy.gate);
      await stage.fresh();
      await settle();
      aChangedText(folder, 'beat/Beat 1.md', 'One-sentence summary', 'BURNS ONE');
      aChangedText(folder, 'beat/Beat 2.md', 'One-sentence summary', 'BURNS TWO');
      await aPieceTyped(writer, 'Beat 1', 'MINE ONE');
      await aPieceTyped(writer, 'Beat 2', 'MINE TWO');
      await settle();

      await writer.clicks('The story');
      await writer.clicks('Beat 1');
      await settled();
      await writer.clicksOpenBesideOn('Beat 1');
      await settled();
      await chosen(writer);
      await writer.clicks('Beat 2');
      await settled();
      await writer.clicksOpenBesideOn('Beat 2');
      await settled();
      await writer.putsTheFocusIn('Page');

      copy.release();
      await settle();

      await expect
        .element(thePanelOn('Beat 2').field('One-sentence summary'))
        .toHaveValue('MINE TWO');
      await expect.element(thePanelOn('Beat 2').field('Page')).toHaveFocus();
      expect(folder.files.get('beat/Beat 2.md')).toContain('BURNS TWO');
    },
  );

  it('leaves the file text and its focus and scroll alone when another piece is settled', async () => {
    const copy = aHeldCopy();
    const { stage, writer, folder, settle } = aProjectWithTwoBeats(copy.gate);
    await stage.fresh();
    await settle();
    aChangedText(folder, 'beat/Beat 1.md', 'One-sentence summary', 'BURNS ONE');
    aChangedText(folder, 'beat/Beat 2.md', 'One-sentence summary', 'BURNS TWO');
    aChangedText(
      folder,
      'beat/Beat 2.md',
      'Paragraph',
      Array.from({ length: 20 }, (_, line) => `Hollis rows out, line ${line}`).join('\n'),
    );
    await aPieceTyped(writer, 'Beat 1', 'MINE ONE');
    await aPieceTyped(writer, 'Beat 2', 'MINE TWO');
    await settle();

    await writer.clicks('The story');
    await writer.clicks('Beat 1');
    await settled();
    await writer.clicksOpenBesideOn('Beat 1');
    await settled();
    await writer.choosesToKeepMine();
    await writer.clicks('Beat 2');
    await settled();
    await writer.clicksOpenBesideOn('Beat 2');
    await settled();
    await writer.putsTheFocusOnTheFileText();
    const fileText = thePanelOn('Beat 2').changedFile.fileText.element();
    fileText.scrollTop = fileText.scrollHeight;
    const scrolledTo = fileText.scrollTop;
    expect(scrolledTo).toBeGreaterThan(0);

    copy.release();
    await settle();

    await expect.element(thePanelOn('Beat 2').changedFile.fileText).toHaveFocus();
    expect(thePanelOn('Beat 2').changedFile.fileText.element().scrollTop).toBe(scrolledTo);
  });

  it('leaves the message alone when another piece’s file changes', async () => {
    const { stage, writer, folder, settle } = aProjectWithTwoBeats(() =>
      Promise.reject(new Error('the disk went away')),
    );
    await stage.fresh();
    await settle();
    aChangedText(folder, 'beat/Beat 1.md', 'One-sentence summary', 'Maren burns the log');
    await writer.types('Maren hides the log', { piece: 'Beat 1', facet: 'One-sentence summary' });
    await settle();
    await writer.clicksOpenBesideOn('Beat 1');
    await settled();

    await writer.choosesToKeepMine();
    await expect
      .element(thePanelOn('Beat 1').changedFile.failure)
      .toHaveTextContent('Failed when keeping your version.');

    aChangedText(folder, 'beat/Beat 2.md', 'One-sentence summary', 'Hollis burns the log');
    await writer.clicks('Beat 2');
    await settle();
    await writer.types('Hollis hides the log', { piece: 'Beat 2', facet: 'One-sentence summary' });
    await settle();

    await expect
      .element(thePanelOn('Beat 1').changedFile.failure)
      .toHaveTextContent('Failed when keeping your version.');
  });

  it('keeps the choice’s outcome on the panel the writer opened again during it', async () => {
    const copy = aHeldCopy();
    const { stage, writer, folder, settle } = aProjectWithTwoBeats(copy.gate);
    await stage.fresh();
    await settle();
    aChangedText(folder, 'beat/Beat 1.md', 'One-sentence summary', 'BURNS ONE');
    await writer.types('MINE ONE', { piece: 'Beat 1', facet: 'One-sentence summary' });
    await settle();
    await writer.clicksOpenBesideOn('Beat 1');
    await settled();
    await writer.choosesToKeepMine();

    comparesTheFirstChange();
    await settled();
    copy.release();
    await settle();

    await expect
      .element(thePanelOn('Beat 1').changedFile.message)
      .toHaveTextContent('The other version is saved as “Beat 1 (from the folder).md”.');
    expect(thePanelOn('Beat 1').changedFile.actions.keepMine.elements()).toHaveLength(0);
    expect(folder.files.get('beat/Beat 1.md')).toContain('MINE ONE');
  });

  it.each(theChoices)(
    'puts the focus on the panel’s first empty field after $what',
    async ({ chosen, savedAs }) => {
      const { stage, writer, folder, settle } = aProjectWithTwoBeats();
      await stage.fresh();
      await settle();
      aChangedText(folder, 'beat/Beat 1.md', 'One-sentence summary', 'Maren burns the log');
      await writer.types('Maren hides the log', { piece: 'Beat 1', facet: 'One-sentence summary' });
      await settle();
      await writer.clicksOpenBesideOn('Beat 1');
      await settled();

      await chosen(writer);
      await expect.element(thePanelOn('Beat 1').changedFile.message).toHaveTextContent(savedAs);
      await settle();

      await expect.element(thePanelOn('Beat 1').field('Paragraph')).toHaveFocus();
    },
  );

  it('shows both the story’s summaries from its file, on the card and in the open panel', async () => {
    const { stage, writer, folder, settle } = projectOverAFolder(aProject(story()));
    await stage.fresh();
    await settle();
    aChangedText(folder, 'story/The story.md', 'One-sentence summary', 'Maren burns the log');
    aChangedText(folder, 'story/The story.md', 'One-paragraph summary', 'She rows out. It sinks.');
    await writer.types('Maren hides the log', {
      piece: 'The story',
      facet: 'One-sentence summary',
    });
    await settle();
    await writer.clicksOpenBesideOn('The story');
    await settled();

    await writer.choosesToUseTheFile();
    await settle();

    for (const place of [theCard('The story'), thePanelOn('The story')]) {
      await expect.element(place.field('One-sentence summary')).toHaveValue('Maren burns the log');
      await expect
        .element(place.field('One-paragraph summary'))
        .toHaveValue('She rows out. It sinks.');
    }
  });

  it('keeps the file’s text when the writer types next, on the card and in the open panel', async () => {
    const { stage, writer, folder, settle, store } = aProjectWithTwoBeats();
    await stage.fresh();
    await settle();
    aChangedText(folder, 'beat/Beat 1.md', 'One-sentence summary', 'Maren burns the log');
    aChangedText(folder, 'beat/Beat 1.md', 'Paragraph', 'Maren rows out before first light');

    await writer.types('Maren hides the log', { piece: 'Beat 1', facet: 'One-sentence summary' });
    await settle();
    await writer.clicksOpenBesideOn('Beat 1');
    await settled();

    await writer.choosesToUseTheFile();
    await expect
      .element(thePanelOn('Beat 1').changedFile.message)
      .toHaveTextContent('The other version is saved as “Beat 1 (from working-title).md”.');

    await writer.putsTheFocusIn('Paragraph');
    await writer.presses('!');
    await settle();

    await expect.element(theCard('Beat 1').sentence).toHaveValue('Maren burns the log');
    await expect
      .element(thePanelOn('Beat 1').field('Paragraph'))
      .toHaveValue('Maren rows out before first light!');
    expect(JSON.stringify(await store.load())).toContain('Maren rows out before first light!');
  });
});

const moves: ReadonlyArray<{
  readonly what: string;
  readonly play: (writer: ProjectWriter) => Promise<void>;
}> = [
  {
    what: 'a step of the path',
    play: async (writer) => {
      await writer.clicks('Beat 1');
      await settled();
      await writer.clicksThePathTo('The story');
    },
  },
  {
    what: 'adding a scene',
    play: async (writer) => {
      await writer.clicks('Beat 1');
      await settled();
      await writer.addsUnder('Beat 1', 'scene');
    },
  },
];

describe('the motion of a move the app makes', () => {
  it.each(moves)('keeps every animation of $what within 400 ms, easing out', async ({ play }) => {
    const { stage, writer } = projectWith(aProject(story(beat())));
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

  describe('under reduced motion', () => {
    afterEach(async () => {
      await commands.emulateReducedMotion('no-preference');
    });

    it.each(moves)('moves nothing for $what', async ({ play }) => {
      const { stage, writer } = projectWith(aProject(story(beat())));
      await commands.emulateReducedMotion('reduce');
      await stage.fresh();

      await play(writer);

      expect(moving()).toEqual([]);
    });
  });
});

describe('the motion of the panel beside the graph', () => {
  it('slides in over 200 to 300 ms, easing out', async () => {
    const { stage, writer } = projectWith(aProject(story(beat())));
    await stage.fresh();
    await writer.clicks('Beat 1');

    await writer.opensBeside('Beat 1');

    const sliding = moving().filter(
      (animation) => animation instanceof CSSTransition && animation.transitionProperty === 'width',
    );
    expect(sliding).not.toEqual([]);
    for (const animation of sliding) {
      const timing = animation.effect!.getComputedTiming();
      expect(timing.duration).toBeGreaterThanOrEqual(200);
      expect(timing.duration).toBeLessThanOrEqual(300);
      expect(easesOut(timing.easing)).toBe(true);
    }
  });

  it('slides out over 200 to 300 ms, easing out', async () => {
    const { stage, writer } = projectWith(aProject(story(beat())));
    await stage.fresh();
    await writer.clicks('Beat 1');
    await writer.opensBeside('Beat 1');
    await settled();

    await writer.closesThePanel();

    const sliding = moving().filter(
      (animation) => animation instanceof CSSTransition && animation.transitionProperty === 'width',
    );
    expect(sliding).not.toEqual([]);
    for (const animation of sliding) {
      const timing = animation.effect!.getComputedTiming();
      expect(timing.duration).toBeGreaterThanOrEqual(200);
      expect(timing.duration).toBeLessThanOrEqual(300);
      expect(easesOut(timing.easing)).toBe(true);
    }
  });

  it('ends with every visible card where a pane narrowed at rest puts it, with the panel open', async () => {
    const withPanel = projectWith(aProject(story(beat(), beat())));
    await withPanel.stage.fresh();
    await withPanel.writer.clicks('Beat 1');
    await withPanel.writer.opensBeside('Beat 1');
    await settled();
    await laidOut();
    await settled();
    const opened = boxes();

    const atRest = projectWith(aProject(story(beat(), beat())));
    await atRest.stage.fresh();
    await atRest.writer.clicks('Beat 1');
    narrowThePane(880);
    await laidOut();
    await settled();
    await laidOut();
    await settled();

    expect(boxes()).toEqual(opened);
  });

  describe('under reduced motion', () => {
    afterEach(async () => {
      await commands.emulateReducedMotion('no-preference');
    });

    it('opens the panel in one step', async () => {
      const { stage, writer } = projectWith(aProject(story(beat())));
      await commands.emulateReducedMotion('reduce');
      await stage.fresh();
      await writer.clicks('Beat 1');

      await writer.opensBeside('Beat 1');

      expect(moving()).toEqual([]);
      expect(widthOf(thePanelOn('Beat 1').panel.element())).toBe(560);
    });
  });
});

const files = import.meta.glob<string>('/src/ui/project/scenarios/*.approved.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

playScenarioFiles(files, () => vitestBrowserDriver(undefined, 'page'), projectScenarioSteps);
