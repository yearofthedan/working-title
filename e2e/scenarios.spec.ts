import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { playScenarios, type Runner } from '../src/test-helpers/runner/play';
import { readScenarioFile } from '../src/test-helpers/runner/scenario-file';
import type { AppSees } from '../src/ui/app.dsl';
import { journeySteps } from './journey.dsl';
import { newVersionSteps } from './new-version.dsl';
import { privateBuildOn, test as privateBuildTest } from './private-build';
import { test as writerTest } from './writer';
import { windowSteps } from './windows.dsl';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const approvingPath = process.env.SCENARIO_APPROVE ?? '';

const runnerFor = (sees: Pick<AppSees, 'tree'>): Runner => ({
  tree: (markFocus) => sees.tree(markFocus),
  ...(approvingPath === ''
    ? {}
    : {
        read: async (where: string) => readFileSync(join(root, where), 'utf8'),
        write: async (where: string, what: string) => {
          writeFileSync(join(root, where), what);
        },
      }),
});

const playing = (behaviour: string) => ({
  only: behaviour,
  ...(approvingPath === '' ? {} : { approve: true }),
});

for (const name of readdirSync(here).filter((entry) => entry.endsWith('.approved.md'))) {
  const path = relative(root, join(here, name));
  if (approvingPath !== '' && approvingPath !== path) continue;

  const text = readFileSync(join(root, path), 'utf8');
  const file = readScenarioFile(text);
  const treeRoot = file.sees === 'the app' ? 'page' : 'main';

  if (file.serves === 'a private build') {
    privateBuildTest.describe(path, () => {
      privateBuildTest.use({ treeRoot });
      for (const { behaviour } of file.scenarios) {
        privateBuildTest(behaviour, async ({ writer, page, build }) => {
          await playScenarios(
            { path, text },
            runnerFor(writer.sees),
            {
              ...journeySteps(writer, writer.sees),
              ...newVersionSteps(privateBuildOn(page, build)),
            },
            playing(behaviour),
          );
        });
      }
    });
    continue;
  }

  writerTest.describe(path, () => {
    writerTest.use({ treeRoot });
    for (const { behaviour } of file.scenarios) {
      writerTest(behaviour, async ({ writer }) => {
        await playScenarios(
          { path, text },
          runnerFor(writer.sees),
          {
            ...journeySteps(writer, writer.sees),
            ...windowSteps(writer, writer.sees, writer.windows),
          },
          playing(behaviour),
        );
      });
    }
  });
}
