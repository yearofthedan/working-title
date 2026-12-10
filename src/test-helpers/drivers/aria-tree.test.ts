import { describe, expect, it } from 'vite-plus/test';
import { readScenarioFile } from '../runner/scenario-file';
import { merging, parsing, printing, type Focus, type Marks } from './aria-tree';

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

  it('reads a heading’s level as a field of its own', () => {
    const [heading] = parsing(['- heading "Scene 1" [level=4]']);

    expect(heading?.level).toBe(4);
  });

  it('refuses a line with no printed tree in it', () => {
    expect(() => parsing(['garbage- main:'])).toThrow(
      '"garbage- main:" is not a line of a printed tree',
    );
  });

  it('refuses a line indented by an odd number of spaces', () => {
    expect(() => parsing([' - main:'])).toThrow('" - main:" is not a line of a printed tree');
  });

  it('refuses a line that skips a level of the tree', () => {
    expect(() => parsing(['- main:', '    - group "Scene 1":'])).toThrow(
      '"    - group "Scene 1":" is not a line of a printed tree',
    );
  });

  it('refuses a line whose name or text it cannot read', () => {
    expect(() => parsing(['- heading "Scene 1'])).toThrow(
      '"- heading "Scene 1" is not a line of a printed tree',
    );
  });
});

const tree = [
  '- main:',
  '  - toolbar "Scenes under Beat 4":',
  '    - group "Scene 1":',
  '      - heading "Scene 1" [level=4]:',
  '        - button "Scene 1"',
  '      - text: List line',
  '      - textbox "List line"',
  '    - group "Scene 2":',
  '      - heading "Scene 2" [level=4]:',
  '        - button "Scene 2"',
  '      - text: List line',
  '      - textbox "List line": Maren bribes the harbourmaster',
];

const thePath = [
  '- banner:',
  '  - navigation "Where you are":',
  '    - list:',
  '      - listitem:',
  '        - button "The story"',
  '      - listitem: ›" / "Beat 1',
  '- main:',
  '  - toolbar "Beats under The story":',
  '    - group "Beat 1":',
];

const theFirstScene: Focus = {
  element: { role: 'group', name: 'Scene 1' },
  inside: { role: 'toolbar', name: 'Scenes under Beat 4' },
};

const theSceneTwoFacet: Focus = {
  element: { role: 'textbox', name: 'List line' },
  inside: { role: 'group', name: 'Scene 2' },
};

const thePathItem: Focus = {
  element: { role: 'listitem', name: 'Beat 1' },
  inside: { role: 'navigation', name: 'Where you are' },
};

const theCard: Focus = {
  element: { role: 'group', name: 'Beat 1' },
  inside: { role: 'toolbar', name: 'Beats under The story' },
};

const readingAsCurrent = (...at: readonly Focus[]): Marks => ({ current: at });

const focusing = (focus: Focus): Marks => ({ ...readingAsCurrent(), focus });

const markedIn = (lines: readonly string[]): readonly string[] =>
  lines.filter((line) => line.includes(' [active]') || line.includes(' [current]'));

describe('merging the marks the page holds', () => {
  it('marks the focused name, which only one line reads', () => {
    const focused: Focus = {
      element: { role: 'button', name: 'Scene 2' },
      inside: { role: 'heading', name: 'Scene 2' },
    };

    expect(markedIn(printing(merging(parsing(tree), focusing(focused))))).toEqual([
      '        - button "Scene 2" [active]',
    ]);
  });

  it('marks the focused facet field, which every card names the same', () => {
    expect(markedIn(printing(merging(parsing(tree), focusing(theSceneTwoFacet))))).toEqual([
      '      - textbox "List line" [active]: Maren bribes the harbourmaster',
    ]);
  });

  it('marks the focused card, which its row holds', () => {
    expect(markedIn(printing(merging(parsing(tree), focusing(theFirstScene))))).toEqual([
      '    - group "Scene 1" [active]:',
    ]);
  });

  it.each(['›" / "Beat 1', 'Beat 1'])('marks the path item printed as %s', (printed) => {
    const theTree = thePath.map((line) => line.replace('›" / "Beat 1', printed));

    expect(markedIn(printing(merging(parsing(theTree), readingAsCurrent(thePathItem))))).toEqual([
      `      - listitem [current]: ${printed}`,
    ]);
  });

  it('marks every piece the page reads as current', () => {
    expect(
      markedIn(printing(merging(parsing(thePath), readingAsCurrent(thePathItem, theCard)))),
    ).toEqual(['      - listitem [current]: ›" / "Beat 1', '    - group "Beat 1" [current]:']);
  });

  it('leaves a tree with no mark as it was printed', () => {
    expect(printing(merging(parsing(tree), readingAsCurrent()))).toEqual(tree);
  });

  it('leaves a marker the renderer printed itself', () => {
    const printed = ['- main:', '  - group "Scene 1" [active] [current]:'];

    expect(printing(merging(parsing(printed), readingAsCurrent()))).toEqual(printed);
  });

  it('refuses a piece whose text no unnamed line carries', () => {
    const bare = ['- paragraph'];
    const wanted: Focus = {
      element: { role: 'paragraph', name: 'Maren rows out' },
      inside: undefined,
    };

    expect(() => merging(parsing(bare), readingAsCurrent(wanted))).toThrow(
      'no line reads paragraph "Maren rows out"',
    );
  });

  it('composes with the focus marker, the focus first', () => {
    expect(
      printing(
        merging(parsing(tree), { ...readingAsCurrent(theFirstScene), focus: theFirstScene }),
      ),
    ).toContain('    - group "Scene 1" [active] [current]:');
  });

  it('refuses a piece the tree does not hold, so a marked tree cannot be a lie', () => {
    const elsewhere: Focus = {
      element: { role: 'group', name: 'Scene 9' },
      inside: { role: 'toolbar', name: 'Scenes under Beat 4' },
    };

    expect(() => merging(parsing(tree), readingAsCurrent(elsewhere))).toThrow(
      'no line reads group "Scene 9" in toolbar "Scenes under Beat 4", so a tree holding the current piece would print as one that does not',
    );
  });

  it('refuses a piece outside any named part, naming it without one', () => {
    const loose: Focus = { element: { role: 'group', name: 'Scene 9' }, inside: undefined };

    expect(() => merging(parsing(tree), readingAsCurrent(loose))).toThrow(
      'no line reads group "Scene 9", so a tree holding the current piece would print as one that does not',
    );
  });

  it('refuses a focus the tree does not hold', () => {
    const elsewhere: Focus = {
      element: { role: 'group', name: 'Scene 9' },
      inside: { role: 'toolbar', name: 'Scenes under Beat 4' },
    };

    expect(() => merging(parsing(tree), focusing(elsewhere))).toThrow(
      'no line reads group "Scene 9" in toolbar "Scenes under Beat 4", so a tree holding focus would print as one that does not',
    );
  });

  it('refuses a piece several lines could read', () => {
    const twice = [
      '- main:',
      '  - group "Scene 1":',
      '    - textbox "List line"',
      '    - textbox "List line"',
    ];
    const everywhere: Focus = {
      element: { role: 'textbox', name: 'List line' },
      inside: { role: 'group', name: 'Scene 1' },
    };

    expect(() => merging(parsing(twice), readingAsCurrent(everywhere))).toThrow(
      'textbox "List line" in group "Scene 1" reads in 2 lines',
    );
  });

  it('refuses a focus whose role or name it cannot read', () => {
    expect(() =>
      merging(parsing(tree), focusing({ element: undefined, inside: undefined })),
    ).toThrow('the element that holds focus is one whose role or name this reader cannot read');
  });
});
