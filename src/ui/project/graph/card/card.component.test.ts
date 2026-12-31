import { describe, expect, it } from 'vite-plus/test';
import type { PieceView } from '../../../../application/project/project';
import { playScenarioFiles } from '../../test-helpers/scenario-entry';
import { vitestBrowserDriver } from '../../../test-helpers/vitest-browser.driver';
import type { CardLook } from './card';
import { theCard, timesDrawn } from './card.page-object';
import {
  aGuidedBeat,
  mountTheCard,
  placeInTheMiddle,
  stageTheCard,
  stageTheCardUnfocused,
  theBeat,
  theCardSettles,
} from './card.harness';
import { cardSeesOn, cardSteps, cardWriterOn } from './card.dsl';
import { bottomOf, roomBetween, topOf } from '../../test-helpers/measures';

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

  it('says what each field asks for on the current card, to the eye and as its description', async () => {
    mountTheCard('current', { piece: aGuidedBeat });

    const { guidance, field } = theCard(theBeat.name);

    await expect.element(guidance('Say it in a line.')).toBeVisible();
    await expect
      .element(field('One-sentence summary'))
      .toHaveAccessibleDescription('Say it in a line.');
    await expect.element(guidance('Say how it feels.')).toBeVisible();
    await expect.element(field('Mood')).toHaveAccessibleDescription('Say how it feels.');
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

  it('says nothing of what the fields ask for on the current card while help is hidden', async () => {
    mountTheCard('current', { piece: aGuidedBeat, helpShown: false });

    const { guidance, field } = theCard(theBeat.name);

    await expect.element(guidance('Say it in a line.')).not.toBeVisible();
    await expect.element(guidance('Say how it feels.')).not.toBeVisible();
    await expect.element(field('One-sentence summary')).not.toHaveAttribute('aria-describedby');
    await expect.element(field('Mood')).not.toHaveAttribute('aria-describedby');
  });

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
