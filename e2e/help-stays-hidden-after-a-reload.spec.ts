import { aProject, story } from '../src/test-helpers/seed/seed';
import { expect, test } from './writer';

const whatTheSentenceAsksFor = 'Your whole story in one line, under about 25 words.';

test.use({ treeRoot: 'page' });

test('help the writer hides is still hidden after a reload', async ({ writer }) => {
  await writer.startsFrom(aProject(story()));
  expect(await writer.theLinesOnTheCard('The story')).toContain(whatTheSentenceAsksFor);

  await writer.hidesHelp();
  await writer.reloads();

  expect(await writer.theButtonsInTheActions()).toContain('Show help');
  expect(await writer.theLinesOnTheCard('The story')).not.toContain(whatTheSentenceAsksFor);
});
