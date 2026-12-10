import { describe, expect, it } from 'vite-plus/test';
import { readScenarioFile } from '../runner/scenario-file';
import { parsing, printing } from './aria-tree';

const files = import.meta.glob<string>('/{src,e2e}/**/*.approved.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const aFolderBlock = /^\s*- (folder|file) "/;

describe('the tree as nodes', () => {
  it('reads every recorded block and prints it back as it reads', () => {
    for (const [path, text] of Object.entries(files)) {
      for (const { behaviour, steps } of readScenarioFile(text).scenarios) {
        for (const step of steps) {
          const block = step.observed ?? [];
          if (block.length === 0 || aFolderBlock.test(block[0] ?? '')) continue;
          expect(printing(parsing(block)), `${path}: ${behaviour}`).toEqual(block);
        }
      }
    }
  });

  it.each([
    '- button "Open beside" [pressed]',
    '- textbox "Page" [disabled]',
    '- button "Scene 1" [expanded=false]',
    '- textbox "One-sentence summary": Maren said "no more"',
  ])('reads and prints %s as the line it is', (line) => {
    expect(printing(parsing([line]))).toEqual([line]);
  });

  it('refuses a line whose name or text it cannot read', () => {
    expect(() => parsing(['- heading "Scene 1'])).toThrow(
      '"- heading "Scene 1" is not a line of a printed tree',
    );
  });
});
