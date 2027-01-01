import { describe, expect, it } from 'vite-plus/test';
import { snowflakeExtended } from '../../methods/snowflake-extended';
import { digestOf, pieceFileText } from '../../ports/piece-file';
import type { PieceDocument } from '../../ports/projects-folder';
import { restoredFrom, unheldIn, type FolderContents, type FolderFile } from './restore';

const copyLabels = ['from the folder', 'from working-title'];

const theStory: PieceDocument = {
  directory: 'story',
  stem: 'The story',
  id: 'the story',
  definition: 'story',
  parent: null,
  order: 0,
  facets: [
    { label: 'One-sentence summary', text: 'A ferryman learns the river took his brother' },
    { label: 'One-paragraph summary', text: '' },
  ],
};

const aBeat = (order: number, summary = '', over: Partial<PieceDocument> = {}): PieceDocument => ({
  directory: 'beat',
  stem: `Beat ${order + 1}`,
  id: `beat ${order + 1}`,
  definition: 'beat',
  parent: 'the story',
  order,
  facets: [
    { label: 'One-sentence summary', text: summary },
    { label: 'Paragraph', text: '' },
    { label: 'Page', text: '' },
  ],
  ...over,
});

const aScene = (beat: string, order: number, line = ''): PieceDocument => ({
  directory: 'scene',
  stem: `Scene ${order + 1}${beat === 'beat 1' ? '' : ` (${beat})`}`,
  id: `${beat} scene ${order + 1}`,
  definition: 'scene',
  parent: beat,
  order,
  facets: [
    { label: 'List line', text: line },
    { label: 'Narrative', text: '' },
    { label: 'Prose', text: '' },
  ],
});

const fileOf = (piece: PieceDocument): FolderFile => ({
  directory: piece.directory,
  name: `${piece.stem}.md`,
  blob: new Blob([pieceFileText(piece)]),
});

const aFile = (path: string, text: string | Uint8Array<ArrayBuffer>): FolderFile => {
  const at = path.indexOf('/');
  return { directory: path.slice(0, at), name: path.slice(at + 1), blob: new Blob([text]) };
};

const held = (
  files: readonly FolderFile[],
  over: Partial<FolderContents> = {},
): FolderContents => ({
  name: 'The Ferryman',
  title: 'The Ferryman',
  method: 'snowflake-extended',
  version: 2,
  files,
  ...over,
});

const ids = (): (() => string) => {
  let next = 0;
  return () => `new ${(next += 1)}`;
};

const restoring = (files: readonly FolderFile[], over: Partial<FolderContents> = {}) =>
  restoredFrom(snowflakeExtended, held(files, over), copyLabels, ids());

const theTree = (restored: Awaited<ReturnType<typeof restoring>>) =>
  restored?.project.pieces.map(({ id, parent, order, stem }) => ({ id, parent, order, stem }));

describe('a project restored from its folder', () => {
  it('brings back each piece in its place, with its facets', async () => {
    const restored = await restoring([
      fileOf(theStory),
      fileOf(aBeat(0)),
      fileOf(aBeat(1, 'Maren rows out')),
      fileOf(aScene('beat 1', 0, 'The river rises')),
    ]);

    expect(restored?.project).toMatchObject({
      title: 'The Ferryman',
      method: 'snowflake-extended',
      version: 2,
      folder: 'The Ferryman',
    });
    expect(theTree(restored)).toEqual([
      { id: 'the story', parent: null, order: 0, stem: 'The story' },
      { id: 'beat 1', parent: 'the story', order: 0, stem: 'Beat 1' },
      { id: 'beat 1 scene 1', parent: 'beat 1', order: 0, stem: 'Scene 1' },
      { id: 'beat 2', parent: 'the story', order: 1, stem: 'Beat 2' },
    ]);
    expect(restored?.project.pieces.find(({ id }) => id === 'beat 2')?.facets).toEqual({
      'one-sentence-summary': 'Maren rows out',
      paragraph: '',
      page: '',
    });
    expect(restored?.unopened).toEqual([]);
    expect(restored?.rehomed).toEqual([]);
  });

  it('records each file as written, so nothing in the folder is written again', async () => {
    const restored = await restoring([fileOf(theStory)]);

    expect(restored?.project.pieces[0]?.written).toBe(await digestOf(pieceFileText(theStory)));
  });

  it('keeps the order of siblings and closes the gaps between them', async () => {
    const restored = await restoring([fileOf(theStory), fileOf(aBeat(4)), fileOf(aBeat(1))]);

    expect(theTree(restored)?.slice(1)).toEqual([
      { id: 'beat 2', parent: 'the story', order: 0, stem: 'Beat 2' },
      { id: 'beat 5', parent: 'the story', order: 1, stem: 'Beat 5' },
    ]);
  });

  it('passes over the copies kept when the writer settled a changed file', async () => {
    const restored = await restoring([
      fileOf(theStory),
      fileOf(aBeat(1)),
      aFile('beat/Beat 2 (from the folder).md', pieceFileText(aBeat(1, 'old'))),
      aFile('beat/Beat 2 (from working-title) 2.md', 'the writer’s own text'),
    ]);

    expect(theTree(restored)?.map(({ id }) => id)).toEqual(['the story', 'beat 2']);
    expect(restored?.unopened).toEqual([]);
  });

  it('passes over files that are not pieces', async () => {
    const restored = await restoring([
      fileOf(theStory),
      aFile('beat/.DS_Store', 'x'),
      aFile('notes/Ideas.md', 'the writer’s ideas'),
    ]);

    expect(theTree(restored)?.map(({ id }) => id)).toEqual(['the story']);
    expect(restored?.unopened).toEqual([]);
  });

  it('brings back a piece whose facets are not laid out as written, empty and not written', async () => {
    const changed = `${pieceFileText(aBeat(1, 'Maren rows out'))}## Notes of my own\nmore\n`;
    const restored = await restoring([fileOf(theStory), aFile('beat/Beat 2.md', changed)]);

    const beat = restored?.project.pieces.find(({ id }) => id === 'beat 2');
    expect(beat).toMatchObject({ parent: 'the story', order: 0, stem: 'Beat 2', facets: {} });
    expect(beat?.written).toBeUndefined();
    expect(restored?.unopened).toEqual([]);
  });

  it('brings back a story whose file was written before its paragraph was added, and records the file as written', async () => {
    const before =
      '---\nid: "the story"\ndefinition: "story"\nparent: null\norder: 0\n---\n' +
      '## One-sentence summary\nA ferryman learns the truth\n';
    const restored = await restoring([aFile('story/The story.md', before)]);

    expect(restored?.project.pieces[0]?.facets).toEqual({
      'one-sentence-summary': 'A ferryman learns the truth',
      'one-paragraph-summary': '',
    });
    expect(restored?.project.pieces[0]?.written).toBe(await digestOf(before));
  });

  it.each([
    ['beat', 'beat/Beat 2.md', () => pieceFileText(aBeat(1, 'Maren')), '## Page\n'],
    [
      'scene',
      'scene/Scene 1.md',
      () => pieceFileText(aScene('beat 2', 0, 'It rises')),
      '## Prose\n',
    ],
  ])(
    'brings back a %s whose file is missing a facet, empty and not written',
    async (directory, path, text, heading) => {
      const restored = await restoring([
        fileOf(theStory),
        ...(directory === 'scene' ? [fileOf(aBeat(1))] : []),
        aFile(path, text().replace(heading, '')),
      ]);

      const piece = restored?.project.pieces.find(({ definition }) => definition === directory);
      expect(piece?.facets).toEqual({});
      expect(piece?.written).toBeUndefined();
    },
  );

  it('brings back a piece whose file is not UTF-8, empty and not written', async () => {
    const bytes = new TextEncoder().encode(pieceFileText(aBeat(1, 'Maren')));
    const broken = new Uint8Array([...bytes, 0xff]);
    const restored = await restoring([fileOf(theStory), aFile('beat/Beat 2.md', broken)]);

    const beat = restored?.project.pieces.find(({ id }) => id === 'beat 2');
    expect(beat?.facets).toEqual({});
    expect(beat?.written).toBeUndefined();
  });

  it.each([
    ['has no frontmatter', 'beat/Beat 4.md', '## One-sentence summary\nMaren\n'],
    [
      'names a definition the method does not have',
      'beat/Beat 4.md',
      pieceFileText(aBeat(3, '', { definition: 'chapter' })),
    ],
    [
      'names a definition other than its folder’s',
      'beat/Beat 4.md',
      pieceFileText(aBeat(3, '', { definition: 'scene' })),
    ],
    ['is named as no piece could be', 'beat/Beat 4?.md', pieceFileText(aBeat(3))],
    ['is a beat with no parent', 'beat/Beat 4.md', pieceFileText(aBeat(3, '', { parent: null }))],
    [
      'is a second story',
      'story/The story (2).md',
      pieceFileText({ ...theStory, id: 'another story' }),
    ],
    ['is a second file for the same piece', 'beat/Beat 2 copy.md', pieceFileText(aBeat(1))],
    [
      'is a scene under a piece that is not a beat',
      'scene/Scene 1.md',
      pieceFileText({ ...aScene('beat 1', 0), parent: 'the story' }),
    ],
  ])('leaves out a file that %s, and names it', async (_, path, text) => {
    const restored = await restoring([fileOf(theStory), fileOf(aBeat(1)), aFile(path, text)]);

    expect(theTree(restored)?.map(({ id }) => id)).toEqual(['the story', 'beat 2']);
    expect(restored?.unopened).toEqual([path]);
  });

  it('starts an empty story when the story’s file is missing, and keeps the beats under it', async () => {
    const restored = await restoring([fileOf(aBeat(0, 'Maren rows out'))]);

    expect(theTree(restored)).toEqual([
      { id: 'new 1', parent: null, order: 0, stem: 'The story' },
      { id: 'beat 1', parent: 'new 1', order: 0, stem: 'Beat 1' },
    ]);
    expect(restored?.rehomed).toEqual([]);
  });

  it('puts the scenes of a missing beat under a new empty beat at the end, and says so', async () => {
    const restored = await restoring([
      fileOf(theStory),
      fileOf(aBeat(0)),
      fileOf(aBeat(1)),
      fileOf(aScene('beat 3', 0, 'The river rises')),
      fileOf(aScene('beat 3', 1)),
    ]);

    expect(theTree(restored)).toEqual([
      { id: 'the story', parent: null, order: 0, stem: 'The story' },
      { id: 'beat 1', parent: 'the story', order: 0, stem: 'Beat 1' },
      { id: 'beat 2', parent: 'the story', order: 1, stem: 'Beat 2' },
      { id: 'new 1', parent: 'the story', order: 2, stem: 'Beat 3' },
      { id: 'beat 3 scene 1', parent: 'new 1', order: 0, stem: 'Scene 1 (beat 3)' },
      { id: 'beat 3 scene 2', parent: 'new 1', order: 1, stem: 'Scene 2 (beat 3)' },
    ]);
    expect(restored?.rehomed).toEqual([
      {
        name: 'Beat 3',
        children: 2,
        childLabel: 'Scene',
        childPlural: 'Scenes',
        lostLabel: 'Beat',
      },
    ]);
  });

  it('names a new beat so it writes no file over one the folder already holds', async () => {
    const restored = await restoring([
      fileOf(theStory),
      fileOf(aBeat(0)),
      aFile('beat/Beat 2.md', 'broken'),
      fileOf(aScene('beat 9', 0)),
    ]);

    expect(restored?.project.pieces.find(({ id }) => id === 'new 1')?.stem).toBe('Beat 2 (2)');
    expect(restored?.unopened).toEqual(['beat/Beat 2.md']);
  });

  it('takes the method’s version when the project file has lost its own', async () => {
    const restored = await restoring([fileOf(theStory)], { version: undefined });

    expect(restored?.project.version).toBe(snowflakeExtended.version);
  });

  it('opens nothing from a folder kept by another method', async () => {
    expect(await restoring([fileOf(theStory)], { method: 'save-the-cat' })).toBeUndefined();
  });
});

describe('the files a project the browser holds has no piece for', () => {
  const unheldWith = async (...files: readonly FolderFile[]): Promise<readonly string[]> => {
    const project = (await restoring([fileOf(theStory), fileOf(aBeat(1))]))!.project;
    return unheldIn(snowflakeExtended, project, held([fileOf(theStory), ...files]), copyLabels);
  };

  it('are none where every file is a piece’s own, whatever text it holds now', async () => {
    expect(await unheldWith(fileOf(aBeat(1, 'changed outside the app')))).toEqual([]);
  });

  it('are named in order, each a piece the project does not hold', async () => {
    expect(
      await unheldWith(fileOf(aScene('beat 1', 0)), fileOf(aBeat(3)), fileOf(aBeat(1))),
    ).toEqual(['beat/Beat 4.md', 'scene/Scene 1.md']);
  });

  it('are named where another piece’s file took the place of one the project holds', async () => {
    const another = pieceFileText(aBeat(1, '', { id: 'a beat from elsewhere' }));

    expect(await unheldWith(aFile('beat/Beat 2.md', another))).toEqual(['beat/Beat 2.md']);
  });

  it('are named where a piece’s file was renamed, since the app reads the piece at its own path', async () => {
    expect(await unheldWith(aFile('beat/The burning log.md', pieceFileText(aBeat(1))))).toEqual([
      'beat/The burning log.md',
    ]);
  });

  it('are named where they are no piece at all, or a second file for one', async () => {
    expect(
      await unheldWith(
        aFile('beat/Beat 9.md', 'not a piece'),
        fileOf(aBeat(1)),
        aFile('beat/Beat 2 copy.md', pieceFileText(aBeat(1))),
      ),
    ).toEqual(['beat/Beat 2 copy.md', 'beat/Beat 9.md']);
  });

  it('leave out a piece’s own file that no longer reads as a piece, which the piece itself reports', async () => {
    expect(await unheldWith(aFile('beat/Beat 2.md', 'Notes for later'))).toEqual([]);
  });

  it('leave out the copies kept when the writer settled a changed file, and files that are not pieces', async () => {
    expect(
      await unheldWith(
        aFile('beat/Beat 2 (from the folder).md', pieceFileText(aBeat(1, 'old'))),
        aFile('beat/.DS_Store', 'x'),
        aFile('notes/Ideas.md', 'the writer’s ideas'),
      ),
    ).toEqual([]);
  });
});
