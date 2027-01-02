import { describe, expect, it } from 'vite-plus/test';
import type { PieceView } from '../../../../application/project/project';
import { playScenarioFiles } from '../../test-helpers/scenario-entry';
import { vitestBrowserDriver } from '../../../test-helpers/vitest-browser.driver';
import type { CardLook } from './card';
import { theCard, timesDrawn } from './card.page-object';
import {
  aBeatWritten,
  aGuidedBeat,
  drawAs,
  mountTheCard,
  placeInTheMiddle,
  stageTheCard,
  stageTheCardUnfocused,
  theBeat,
  theCardSettles,
  theRowStop,
  theStory,
} from './card.harness';
import { cardSeesOn, cardSteps, cardWriterOn } from './card.dsl';
import { bottomOf, roomBetween, topOf } from '../../test-helpers/measures';
import { expectRingOnTheEdgeOf } from '../test-helpers/measures';
import { textDrawnIn } from './test-helpers/measures';

const theSentence = "A widow hunts the man who sank her husband's ship";

const cardLooks: readonly CardLook[] = ['current', 'card', 'hidden'];

const writer = cardWriterOn(vitestBrowserDriver(), stageTheCard, stageTheCardUnfocused);

const sees = cardSeesOn(vitestBrowserDriver());

const beatWith = (text: string): PieceView => ({
  ...theBeat,
  facets: [{ id: 'one-sentence-summary', label: 'One-sentence summary', text }],
});

describe('the card mounted alone', () => {
  it.each(cardLooks)('is drawn in the %s look without the graph', async (as) => {
    mountTheCard(as);

    await expect.element(theCard(theBeat.name).card).toHaveClass(as, { exact: true });
  });

  it('makes a hidden card inert', async () => {
    mountTheCard('hidden');

    await expect.element(theCard(theBeat.name).card).toHaveAttribute('inert');
  });

  it.each(cardLooks.filter((look) => look !== 'hidden'))(
    'leaves a %s card reachable',
    async (as) => {
      mountTheCard(as);

      await expect.element(theCard(theBeat.name).card).not.toHaveAttribute('inert');
    },
  );

  it('marks the current card as where the writer is', async () => {
    mountTheCard('current');

    await expect.element(theCard(theBeat.name).card).toBeCurrent();
  });

  it.each(cardLooks.filter((look) => look !== 'current'))(
    'marks no %s card as where the writer is',
    async (as) => {
      mountTheCard(as);

      await expect.element(theCard(theBeat.name).card).not.toBeCurrent();
    },
  );

  it.each([
    { as: 'current' as const, on: 'the current card' },
    { as: 'card' as const, on: 'a card that is not current' },
  ])('shows only the number in place of the name on $on', ({ as }) => {
    mountTheCard(as);
    const { heading } = theCard(theBeat.name);

    expect(heading.element().textContent).toBe('Beat 2');
    expect(textDrawnIn(heading)).toBe('2');
  });

  it('keeps the story’s name on its card', () => {
    mountTheCard('card', { piece: theStory });

    expect(textDrawnIn(theCard(theStory.name).heading)).toBe('The story');
  });

  it.each([
    { on: 'a beat’s card', piece: theBeat },
    { on: 'the story’s card', piece: theStory },
  ])(
    'draws the ring on the edge of the card when the tab reaches the name on $on',
    async ({ piece }) => {
      mountTheCard('card', { piece, focus: theRowStop });
      const { card, nameButton } = theCard(piece.name);

      await writer.tabsForward();

      await expect.element(nameButton).toHaveFocus();
      await expectRingOnTheEdgeOf(card);
      await expect.element(nameButton).toHaveStyle({ outlineStyle: 'none' });
      await expect
        .element(card)
        .toHaveStyle({ outlineStyle: 'solid', outlineColor: 'rgba(0, 0, 0, 0)' });
    },
  );

  it("draws the sentence on the current piece's card once", () => {
    const card = mountTheCard('current', { piece: beatWith(theSentence) });

    expect(timesDrawn(card.element, theSentence)).toBe(1);
  });

  it("draws a card's sentence in the muted colour", () => {
    mountTheCard('card', { piece: beatWith(theSentence) });

    const { shown, label } = theCard(theBeat.name);

    expect(getComputedStyle(shown(theSentence).element()).color).toBe(
      getComputedStyle(label.element()).color,
    );
  });

  it('shows a card’s sentence small and in the interface font', () => {
    mountTheCard('card', { piece: beatWith(theSentence) });

    const { shown, heading, sentence } = theCard(theBeat.name);
    const shownStyle = getComputedStyle(shown(theSentence).element());
    const typed = getComputedStyle(sentence.element());

    expect(Number.parseFloat(shownStyle.fontSize)).toBeLessThan(Number.parseFloat(typed.fontSize));
    expect(shownStyle.fontFamily).toBe(getComputedStyle(heading.element()).fontFamily);
  });

  it("keeps the add button inside the current piece's card", () => {
    mountTheCard('current');

    const { facet, actions } = theCard(theBeat.name);

    expect(topOf(actions.addAScene.element())).toBeGreaterThanOrEqual(topOf(facet.element()));
    expect(bottomOf(actions.addAScene.element())).toBeLessThanOrEqual(bottomOf(facet.element()));
  });

  it.each([
    ['tabbing', () => writer.tabsForward()],
    ['a click', () => writer.clicksTheCard()],
  ])('shows the keys without resizing the card when focus arrives by %s', async (_how, arrive) => {
    const mounted = mountTheCard('current');
    placeInTheMiddle(mounted);
    await theCardSettles();
    const unfocused = mounted.size();
    const { card, keys } = theCard(theBeat.name);

    await arrive();

    await expect.element(card).toHaveFocus();
    await expect.element(keys).toBeVisible();
    expect(mounted.size()).toEqual(unfocused);
  });

  it('shows the keys as one line of single spaces', () => {
    mountTheCard('current');

    const { keys } = theCard(theBeat.name);

    expect(keys.element().textContent?.replace(/\n\s*/g, '')).toBe(
      'Enter to write · Tab for the next row · ← → along the row · ↑ ↓ a level',
    );
  });

  it('reads what the first facet on the card asks for, and refuses any other words', async () => {
    mountTheCard('current', { piece: aGuidedBeat });

    expect(await sees.asks('Beat 2', 'Say it in a line.')).toEqual({
      kind: 'part',
      parts: [{ role: 'paragraph', within: { role: 'group', name: 'Beat 2' } }],
    });
    await expect(sees.asks('Beat 2', 'Say how it feels.')).rejects.toThrow(
      'Beat 2\'s card reads "Say it in a line.", not "Say how it feels."',
    );
  });

  it('says what the field it shows asks for on the current card, to the eye and as its description', async () => {
    placeInTheMiddle(mountTheCard('current', { piece: aGuidedBeat }));
    const { guidance, field } = theCard(theBeat.name);

    await expect.element(guidance('Say it in a line.')).toBeVisible();
    await expect
      .element(field('One-sentence summary'))
      .toHaveAccessibleDescription('Say it in a line.');
    await expect.element(guidance('Say how it feels.')).not.toBeVisible();

    await writer.chooses('Mood');

    await expect.element(guidance('Say how it feels.')).toBeVisible();
    await expect.element(field('Mood')).toHaveAccessibleDescription('Say how it feels.');
    await expect.element(guidance('Say it in a line.')).not.toBeVisible();
  });

  it('leaves room between what a field asks for and the outline of its focus', async () => {
    mountTheCard('current', { piece: aGuidedBeat });
    const { guidance, sentence } = theCard(theBeat.name);

    await writer.putsTheFocusInTheSummary();

    await expect.element(sentence).toHaveStyle({ outlineStyle: 'solid' });
    expect(roomBetween(guidance('Say it in a line.'), sentence)).toBeGreaterThanOrEqual(4);
  });

  it.each(cardLooks.filter((look) => look !== 'current'))(
    'says nothing of what the fields ask for on a %s card',
    async (as) => {
      mountTheCard(as, { piece: aGuidedBeat });

      const { guidance, field } = theCard(theBeat.name);

      await expect.element(guidance('Say it in a line.')).not.toBeVisible();
      await expect.element(field('One-sentence summary')).not.toHaveAttribute('aria-describedby');
    },
  );

  it.each([
    { choice: 'Sentence', label: 'One-sentence summary', line: 'Say it in a line.' },
    { choice: 'Mood', label: 'Mood', line: 'Say how it feels.' },
  ])(
    'says nothing of what $label asks for on the current card while help is hidden',
    async ({ choice, label, line }) => {
      placeInTheMiddle(mountTheCard('current', { piece: aGuidedBeat, helpShown: false }));
      const { guidance, field } = theCard(theBeat.name);

      await writer.chooses(choice);

      await expect.element(field(label)).toBeVisible();
      await expect.element(guidance(line)).not.toBeVisible();
      await expect.element(field(label)).not.toHaveAttribute('aria-describedby');
    },
  );

  it('leaves no gap on a card for the line it does not show', () => {
    const plain = mountTheCard('card').size();

    const guided = mountTheCard('card', {
      piece: { ...theBeat, facets: aGuidedBeat.facets.slice(0, 1) },
    }).size();

    expect(guided).toEqual(plain);
  });

  it('elaborates the field with its text on each keystroke', async () => {
    const typed: string[] = [];
    mountTheCard('current', {
      elaborate: (_piece, _facet, text) => {
        typed.push(text);
        return Promise.resolve();
      },
    });

    await writer.putsTheFocusInTheSummary();
    await writer.presses('m');
    await writer.presses('a');

    expect(typed).toEqual(['m', 'ma']);
  });
});

describe('a card with more than one facet', () => {
  const parts = theCard(theBeat.name);
  const sentence = parts.field('One-sentence summary');
  const mood = parts.field('Mood');

  it('shows the last facet written when it becomes current, and marks which one it is', async () => {
    mountTheCard('current', { piece: aBeatWritten('Maren rows out', 'Uneasy') });

    await expect.element(mood).toBeVisible();
    await expect.element(sentence).not.toBeVisible();
    await expect.element(parts.buttonNamed('Mood')).toHaveAttribute('aria-pressed', 'true');
    await expect.element(parts.buttonNamed('Sentence')).toHaveAttribute('aria-pressed', 'false');
  });

  it('shows the first facet when it becomes current with none written', async () => {
    mountTheCard('current', { piece: aGuidedBeat });

    await expect.element(sentence).toBeVisible();
    await expect.element(mood).not.toBeVisible();
    await expect.element(parts.buttonNamed('Sentence')).toHaveAttribute('aria-pressed', 'true');
    await expect.element(parts.buttonNamed('Mood')).toHaveAttribute('aria-pressed', 'false');
  });

  it('shows the first facet, and nothing to choose with, when it is not current', async () => {
    mountTheCard('card', { piece: aBeatWritten('Maren rows out', 'Uneasy') });

    await expect.element(parts.shown('Maren rows out')).toBeVisible();
    await expect.element(parts.shown('Uneasy')).not.toBeVisible();
    await expect.element(mood).not.toBeVisible();
    await expect.element(parts.buttonNamed('Sentence')).not.toBeVisible();
    await expect.element(parts.buttonNamed('Mood')).not.toBeVisible();
  });

  it('keeps the facet chosen while it is current, and forgets it once it is not', async () => {
    const piece = aBeatWritten('Maren rows out', 'Uneasy');
    const card = mountTheCard('current', { piece });
    placeInTheMiddle(card);

    await writer.chooses('Sentence');
    drawAs(card, 'current', piece);
    await expect.element(sentence).toBeVisible();

    drawAs(card, 'card', piece);
    drawAs(card, 'current', piece);
    await expect.element(mood).toBeVisible();
  });

  it('puts the cursor in an empty facet when it is chosen', async () => {
    placeInTheMiddle(mountTheCard('current', { piece: aBeatWritten('Maren rows out', '') }));

    await writer.chooses('Mood');

    await expect.element(mood).toHaveFocus();
  });

  it('leaves the focus on the choice when a written facet is chosen with the keyboard', async () => {
    mountTheCard('current', { piece: aBeatWritten('Maren rows out', 'Uneasy') });
    await writer.putsTheFocusOnTheChoiceOf('Sentence');

    await writer.presses('Enter');

    await expect.element(sentence).toBeVisible();
    await expect.element(parts.buttonNamed('Sentence')).toHaveFocus();
  });

  it('puts the focus on the choice when a written facet is clicked with the cursor in the other', async () => {
    placeInTheMiddle(mountTheCard('current', { piece: aBeatWritten('Maren rows out', 'Uneasy') }));
    await writer.putsTheFocusIn('Mood');

    await writer.chooses('Sentence');

    await expect.element(sentence).toBeVisible();
    await expect.element(parts.buttonNamed('Sentence')).toHaveFocus();
  });

  it('goes to the facet it shows with Enter', async () => {
    mountTheCard('current', { piece: aBeatWritten('Maren rows out', 'Uneasy') }).focus();

    await writer.presses('Enter');

    await expect.element(mood).toHaveFocus();
  });

  it('tabs through the choices, the facet it shows and its actions, round to the first choice', async () => {
    mountTheCard('current', { piece: aBeatWritten('Maren rows out', 'Uneasy') });
    await writer.putsTheFocusOnTheChoiceOf('Sentence');

    for (const stop of [
      parts.buttonNamed('Mood'),
      mood,
      parts.actions.addAScene,
      parts.actions.openBeside,
      parts.buttonNamed('Sentence'),
    ]) {
      await writer.tabsForward();
      await expect.element(stop).toHaveFocus();
    }

    await writer.tabsBackward();
    await expect.element(parts.actions.openBeside).toHaveFocus();
  });

  it('keeps the add button under whichever facet it shows', async () => {
    placeInTheMiddle(mountTheCard('current', { piece: aGuidedBeat }));

    for (const [choice, field] of [
      ['Mood', mood],
      ['Sentence', sentence],
    ] as const) {
      await writer.chooses(choice);
      expect(topOf(parts.actions.addAScene.element())).toBeGreaterThanOrEqual(
        bottomOf(field.element()),
      );
    }
  });
});

describe('opening a piece beside the graph from its card', () => {
  const { openBeside } = theCard(theBeat.name).actions;
  const [first, second] = aGuidedBeat.facets;

  it.each([
    { what: 'a long facet', piece: theBeat },
    {
      what: 'two facets on the card',
      piece: { ...theBeat, facets: [first!, second!], longFacets: [] },
    },
  ])('is offered for a piece with $what', async ({ piece }) => {
    mountTheCard('current', { piece });

    await expect.element(openBeside).toBeInTheDocument();
  });

  it('is not offered for a piece whose one facet is on the card', async () => {
    mountTheCard('current', { piece: { ...theBeat, longFacets: [] } });

    await expect.element(openBeside).not.toBeInTheDocument();
  });

  it('is the only button on a card with one facet and nothing to add', async () => {
    mountTheCard('current', { piece: { ...theBeat, childLabel: undefined } });

    expect(theCard(theBeat.name).buttons.elements()).toEqual([openBeside.element()]);
  });
});

const files = import.meta.glob<string>('/src/ui/project/graph/card/scenarios/*.approved.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

playScenarioFiles(
  files,
  () => vitestBrowserDriver(),
  (driver) =>
    cardSteps(cardWriterOn(driver, stageTheCard, stageTheCardUnfocused), cardSeesOn(driver)),
);
