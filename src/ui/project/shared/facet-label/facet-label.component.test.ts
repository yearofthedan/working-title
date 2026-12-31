import { afterEach, describe, expect, it } from 'vite-plus/test';
import { commands } from 'vite-plus/test/browser';
import {
  bringMovesToTheirLastMoment,
  finishMoves,
  holdMoves,
  holdNewMovesAtTheirStart,
  moving,
} from '../../../test-helpers/staging';
import { vitestBrowserDriver } from '../../../test-helpers/vitest-browser.driver';
import { facetLabelSeesOn, facetLabelWriterOn } from './facet-label.dsl';
import { mountAFacetLabelWithoutGuidance, mountTheFacetLabel } from './facet-label.harness';
import { theFacetLabel } from './facet-label.page-object';

const writer = facetLabelWriterOn(vitestBrowserDriver());
const sees = facetLabelSeesOn(vitestBrowserDriver());

describe('the facet label mounted alone', () => {
  it('names the field it is for', async () => {
    mountTheFacetLabel();
    const { label, field } = theFacetLabel();

    await expect.element(label('Page')).toBeVisible();

    await writer.putsTheFocusIn('Page');

    await expect.element(field('Page')).toHaveFocus();
  });

  it('shows what the facet asks for only while it is asked to', async () => {
    const facetLabel = mountTheFacetLabel();
    const line = theFacetLabel().guidance('Say it in a page.');

    await expect.element(line).not.toBeVisible();

    facetLabel.show(true);

    await expect.element(line).toBeVisible();

    facetLabel.show(false);

    await expect.element(line).not.toBeVisible();
  });

  it('tells a test what the facet asks for only while the line is shown', async () => {
    const facetLabel = mountTheFacetLabel();

    expect(await sees.whatTheFacetAsks()).toBe('');

    facetLabel.show(true);

    expect(await sees.whatTheFacetAsks()).toBe('Say it in a page.');
  });

  it('describes the field by what the facet asks for, with the line shown or not', async () => {
    const facetLabel = mountTheFacetLabel();
    const { field, guidance } = theFacetLabel();

    await expect.element(field('Page')).not.toHaveAttribute('aria-describedby');

    facetLabel.describe(true);

    await expect.element(guidance('Say it in a page.')).not.toBeVisible();
    await expect.element(field('Page')).toHaveAccessibleDescription('Say it in a page.');

    facetLabel.show(true);

    await expect.element(field('Page')).toHaveAccessibleDescription('Say it in a page.');

    facetLabel.describe(false);

    await expect.element(field('Page')).not.toHaveAttribute('aria-describedby');
  });

  it('draws the name alone for a facet that does not say what it asks for', async () => {
    const facetLabel = mountAFacetLabelWithoutGuidance();
    const { label, field, everyGuidance } = theFacetLabel();

    facetLabel.describe(true);
    facetLabel.easeTo(true);

    await expect.element(label('Page')).toBeVisible();
    expect(everyGuidance.elements()).toEqual([]);
    await expect.element(field('Page')).not.toHaveAttribute('aria-describedby');
    expect(moving()).toEqual([]);
  });
});

describe('the motion of what a facet asks for', () => {
  const line = theFacetLabel().guidance('Say it in a page.');
  const changes = [
    { what: 'shown', shown: true },
    { what: 'hidden', shown: false },
  ];

  const atRest = (shown: boolean) => {
    const facetLabel = mountTheFacetLabel();
    facetLabel.show(shown);
    return facetLabel;
  };

  it('grows from nothing as it is shown', async () => {
    const facetLabel = atRest(false);

    facetLabel.easeTo(true);

    expect(holdNewMovesAtTheirStart()).toBe(1);
    await expect.element(line).toHaveStyle({ height: '0px', opacity: '0' });

    finishMoves();

    await expect.element(line).toBeVisible();
    await expect.element(line).not.toHaveStyle({ height: '0px' });
  });

  it('fades out before it is gone', async () => {
    const facetLabel = atRest(true);

    facetLabel.easeTo(false);

    expect(holdNewMovesAtTheirStart()).toBe(1);
    await expect.element(line).toHaveStyle({ opacity: '1' });
    bringMovesToTheirLastMoment();
    expect(Number(getComputedStyle(line.element()).opacity)).toBeLessThan(0.1);

    finishMoves();

    await expect.element(line).not.toBeVisible();
  });

  it.each(changes)('turns back from the height it has got to as it is being $what', ({ shown }) => {
    const facetLabel = atRest(!shown);
    const height = (): number => Number.parseFloat(getComputedStyle(line.element()).height);
    facetLabel.easeTo(shown);
    holdMoves();
    moving()[0]!.currentTime = 50;
    const partWayThere = height();
    expect(partWayThere).toBeGreaterThan(1);

    facetLabel.easeTo(!shown);

    expect(holdNewMovesAtTheirStart()).toBe(1);
    expect(height()).toBeCloseTo(partWayThere, 0);
  });

  it('lets a move run on when what it leads to is asked for again', () => {
    const facetLabel = atRest(true);
    facetLabel.easeTo(false);
    const started = moving();
    expect(started).toHaveLength(1);

    facetLabel.easeTo(false);

    expect(moving()).toHaveLength(1);
    expect(moving()[0]).toBe(started[0]);
  });

  it('ends a move at once when it is told to settle', async () => {
    const facetLabel = atRest(true);
    facetLabel.easeTo(false);
    expect(moving()).toHaveLength(1);

    facetLabel.settle();

    expect(moving()).toEqual([]);
    await expect.element(line).not.toBeVisible();
  });

  describe('under reduced motion', () => {
    afterEach(async () => {
      await commands.emulateReducedMotion('no-preference');
    });

    it.each(changes)('moves nothing when it is $what', async ({ shown }) => {
      await commands.emulateReducedMotion('reduce');
      const facetLabel = atRest(!shown);

      facetLabel.easeTo(shown);

      expect(moving()).toEqual([]);
      expect(line.element().checkVisibility()).toBe(shown);
    });
  });
});
