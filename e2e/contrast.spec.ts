import { aProject, beat, story } from '../src/test-helpers/seed/seed';
import { expect, test } from './writer';

const longSentence =
  'She rows out before first light with the chart weighted under a stone and finds a buoy ringing a bell nobody hung there, its rope still wet from a hand.';

test("all text on a new project's graph meets 4.5:1 contrast", async ({ writer }) => {
  await writer.opensANewProject();

  expect(await writer.contrastViolations()).toEqual([]);
});

test("text on the graph's unfaded cards meets 4.5:1 contrast with long sentences in the story and a beat", async ({
  writer,
}) => {
  await writer.startsFrom(aProject(story(beat(), beat())));
  await writer.types(longSentence, { piece: 'The story', facet: 'One-sentence summary' });
  expect(await writer.contrastViolations()).toEqual([]);

  await writer.types(longSentence, { piece: 'Beat 1', facet: 'One-sentence summary' });
  expect(await writer.contrastViolations()).toEqual([]);
});

test("all text on the graph meets 4.5:1 contrast with a scene's long list line", async ({
  writer,
}) => {
  await writer.startsFrom(aProject(story(beat())));
  await writer.addsUnder('Beat 1', 'scene');
  await writer.types(longSentence, { piece: 'Scene 1', facet: 'List line' });

  expect(await writer.contrastViolations()).toEqual([]);
});

const fiveBeatsWritten = aProject(
  story(
    ...Array.from({ length: 5 }, () => ({
      ...beat(),
      facets: { 'one-sentence-summary': longSentence },
    })),
  ),
);

test('a faded row meets 4.5:1 contrast with the pointer over it', async ({ writer }) => {
  await writer.startsFrom(fiveBeatsWritten);
  await writer.hovers('Beat 2');

  expect(await writer.contrastViolationsOnEveryCard()).toEqual([]);
});

test('a faded row meets 4.5:1 contrast while it is dragged', async ({ writer }) => {
  await writer.startsFrom(fiveBeatsWritten);
  await writer.dragsTheRowOfAndHolds('Beat 3', -200);

  expect(await writer.contrastViolationsOnEveryCard()).toEqual([]);
});

test('a faded card meets 4.5:1 contrast when the keyboard reaches it', async ({ writer }) => {
  await writer.startsFrom(aProject(story(beat(), beat(), beat())));
  await writer.types(longSentence, { piece: 'Beat 3', facet: 'One-sentence summary' });
  await writer.clicks('The story');
  await writer.presses('Tab');
  await writer.putsTheFocusOnNameButtonOf('Beat 3');

  expect(await writer.contrastViolationsOnTheFocusedCard()).toEqual([]);
});
