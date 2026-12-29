import { describe, expect, it } from 'vite-plus/test';
import type { ChangedPiece, PieceView } from '../../../application/project';
import { vitestBrowserDriver } from '../../test-helpers/vitest-browser.driver';
import { headingWriterOn } from './heading.dsl';
import { mountTheHeading } from './heading.harness';
import { theHeading } from './heading.page-object';

const writer = headingWriterOn(vitestBrowserDriver());

const aChangedPiece = (id: string, name: string): ChangedPiece => ({
  id,
  name,
  text: '## One-sentence summary\n',
  usable: true,
});

const changedOne = aChangedPiece('beat-1', 'Beat 1');
const changedTwo = aChangedPiece('beat-2', 'Beat 2');

const piece = (id: string, name: string): PieceView => ({
  id,
  name,
  facets: [],
  longFacets: [],
  children: [],
});

const theStory = piece('the-story', 'The story');
const beatOne = piece('beat-1', 'Beat 1');

describe('the project heading', () => {
  it('names the project', async () => {
    const heading = mountTheHeading();

    heading.setTitle('The Ferryman');

    await expect.element(theHeading().heading).toHaveTextContent('The Ferryman');
  });

  it('leads with the way back to Your projects, before the project’s name', async () => {
    let left = 0;
    const heading = mountTheHeading(() => {
      left += 1;
    });
    heading.setTitle('The Ferryman');

    await expect.element(theHeading().banner).toHaveTextContent('Your projects › The Ferryman');
    await expect.element(theHeading().yourProjects).toBeInTheDocument();
    expect(left).toBe(0);

    await writer.goesBackToYourProjects();

    expect(left).toBe(1);
  });

  it('shows where the writer is, with the pieces above the current one as buttons', async () => {
    const heading = mountTheHeading();
    const goneTo: string[] = [];
    heading.showPath([theStory, beatOne], (pieceId: string) => goneTo.push(pieceId));

    await expect.element(theHeading().heading).toBeInTheDocument();
    await expect.element(theHeading().path).toBeInTheDocument();
    await expect.element(theHeading().currentPiece).toHaveTextContent('Beat 1');
    await expect.element(theHeading().currentPiece).toHaveAttribute('aria-current', 'location');
    expect(theHeading().pathButtons.elements()).toHaveLength(1);

    await writer.clicksThePathTo('The story');

    expect(goneTo).toEqual(['the-story']);
  });

  it('replaces the path when the writer moves', async () => {
    const heading = mountTheHeading();
    heading.showPath([theStory, beatOne], () => undefined);

    heading.showPath([beatOne], () => undefined);

    expect(theHeading().pathButtons.elements()).toHaveLength(0);
    await expect.element(theHeading().path).toHaveTextContent('Beat 1');
  });
});

describe('the heading’s notice that files changed outside the app', () => {
  it('names the one piece whose file changed, with Compare opening it', async () => {
    const compared: string[] = [];
    const heading = mountTheHeading();

    heading.setChanges([changedTwo], (pieceId) => compared.push(pieceId));

    await expect
      .element(theHeading().changes)
      .toHaveTextContent('Beat 2’s file in your folder has changed. Compare');

    await writer.compares();

    expect(compared).toEqual(['beat-2']);
  });

  it('counts several changed files, with Compare opening the first', async () => {
    const compared: string[] = [];
    const heading = mountTheHeading();

    heading.setChanges([changedOne, changedTwo], (pieceId) => compared.push(pieceId));

    await expect
      .element(theHeading().changes)
      .toHaveTextContent('2 files in your folder have changed. Compare');

    await writer.compares();

    expect(compared).toEqual(['beat-1']);
  });

  it('shows the notice only while a changed file is waiting for a choice', async () => {
    const heading = mountTheHeading();
    await expect.element(theHeading().changes).toBeEmptyDOMElement();

    heading.setChanges([changedOne], () => undefined);
    await expect.element(theHeading().compare).toBeInTheDocument();

    heading.setChanges([], () => undefined);

    await expect.element(theHeading().changes).toBeEmptyDOMElement();
  });
});
