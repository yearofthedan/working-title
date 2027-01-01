import { describe, expect, it } from 'vite-plus/test';
import type { PieceDocument } from './projects-folder';
import { digestOf, facetsIn, headerIn, pieceFileText } from './piece-file';

const theFrontmatter =
  '---\nid: "a beat"\ndefinition: "beat"\nparent: "the story"\norder: 2\n---\n';

const aPiece = (over: Partial<PieceDocument> = {}): PieceDocument => ({
  directory: 'beat',
  stem: 'Beat 2',
  id: 'a beat',
  definition: 'beat',
  parent: 'the story',
  order: 2,
  facets: [{ label: 'One-sentence summary', text: 'Maren rows out' }],
  ...over,
});

const aSummary = (text: string): { readonly label: string; readonly text: string } => ({
  label: 'One-sentence summary',
  text,
});

describe('the text a piece is written as', () => {
  it('writes the frontmatter in order, then each facet under its own heading', () => {
    expect(
      pieceFileText(
        aPiece({
          facets: [
            aSummary('Maren rows out'),
            { label: 'Whose and where', text: 'Maren, in the harbour' },
          ],
        }),
      ),
    ).toBe(
      `${theFrontmatter}## One-sentence summary\nMaren rows out\n## Whose and where\nMaren, in the harbour\n`,
    );
  });

  it('writes the root with no parent', () => {
    expect(pieceFileText(aPiece({ parent: null, facets: [] }))).toBe(
      '---\nid: "a beat"\ndefinition: "beat"\nparent: null\norder: 2\n---\n',
    );
  });

  it('writes a facet the writer has left empty as its heading alone', () => {
    expect(pieceFileText(aPiece({ facets: [aSummary('')] }))).toBe(
      `${theFrontmatter}## One-sentence summary\n`,
    );
  });

  it('keeps a facet’s text over lines, line by line', () => {
    expect(
      pieceFileText(aPiece({ facets: [aSummary('Maren rows out.\n\nShe does not look back.')] })),
    ).toBe(
      `${theFrontmatter}## One-sentence summary\nMaren rows out.\n\nShe does not look back.\n`,
    );
  });

  it('puts a backslash before a line that would read as a heading', () => {
    expect(pieceFileText(aPiece({ facets: [aSummary('## Page\nMaren rows out.')] }))).toBe(
      `${theFrontmatter}## One-sentence summary\n\\## Page\nMaren rows out.\n`,
    );
  });

  it('puts one more backslash before a line that already starts with one and a heading', () => {
    expect(pieceFileText(aPiece({ facets: [aSummary('\\## x')] }))).toBe(
      `${theFrontmatter}## One-sentence summary\n\\\\## x\n`,
    );
  });
});

describe('the facets read back from a piece’s file', () => {
  it.each([
    ['nothing at all', ''],
    ['text ending in a blank line', 'Maren rows out.\n\n'],
    ['a line that reads as a heading', '## Page\nMaren rows out.'],
    ['a line that reads as an escaped heading', '\\## x'],
    ['a line that mentions a heading', 'see ## Page'],
    ['a line that mentions an escaped heading', 'see \\## Page'],
    ['a line of dashes', '---'],
  ])('reads back a facet holding %s', (_what, text) => {
    const piece = aPiece({
      facets: [aSummary(text), { label: 'Page', text: 'Maren does not look back.' }],
    });

    expect(facetsIn(pieceFileText(piece), piece)).toEqual([text, 'Maren does not look back.']);
  });

  it('reads no facets from the file of a piece that has none', () => {
    const piece = aPiece({ facets: [] });

    expect(facetsIn(pieceFileText(piece), piece)).toEqual([]);
  });

  it('reads a file whose lines end CRLF', () => {
    const piece = aPiece();

    expect(facetsIn(pieceFileText(piece).replaceAll('\n', '\r\n'), piece)).toEqual([
      'Maren rows out',
    ]);
  });

  it('reads a file whose last line has no newline', () => {
    const piece = aPiece();

    expect(facetsIn(pieceFileText(piece).slice(0, -1), piece)).toEqual(['Maren rows out']);
  });

  it('reads CRLF the writer’s text holds as LF', () => {
    const piece = aPiece({ facets: [aSummary('Maren rows out.\r\nShe does not look back.')] });

    expect(facetsIn(pieceFileText(piece), piece)).toEqual([
      'Maren rows out.\nShe does not look back.',
    ]);
  });

  it('keeps a carriage return that no newline follows', () => {
    const piece = aPiece({ facets: [aSummary('Maren rows out.\rShe does not look back.')] });

    expect(facetsIn(pieceFileText(piece), piece)).toEqual([
      'Maren rows out.\rShe does not look back.',
    ]);
  });
});

describe('refusing a piece’s file that does not read back as the piece', () => {
  const twoFacets = (): PieceDocument =>
    aPiece({
      facets: [
        aSummary('Maren rows out'),
        { label: 'Whose and where', text: 'Maren, in the harbour' },
      ],
    });

  it('refuses a file holding a heading the piece has no facet for', () => {
    expect(
      facetsIn(`${pieceFileText(aPiece())}## Page\nMaren rows out.\n`, aPiece()),
    ).toBeUndefined();
  });

  it('refuses a file missing a facet’s heading', () => {
    expect(
      facetsIn(pieceFileText(twoFacets()).replace('## Whose and where\n', ''), twoFacets()),
    ).toBeUndefined();
  });

  it('refuses a file whose headings are reordered', () => {
    const file = `${theFrontmatter}## Whose and where\nMaren, in the harbour\n## One-sentence summary\nMaren rows out\n`;

    expect(facetsIn(file, twoFacets())).toBeUndefined();
  });

  it('refuses a file whose frontmatter the writer edited', () => {
    const piece = aPiece();

    expect(facetsIn(pieceFileText(piece).replace('order: 2', 'order: 3'), piece)).toBeUndefined();
  });

  it('refuses a file with a stray line between the frontmatter and the first heading', () => {
    const piece = aPiece();
    const file = pieceFileText(piece).replace(
      '## One-sentence summary',
      'A stray line\n## One-sentence summary',
    );

    expect(facetsIn(file, piece)).toBeUndefined();
  });
});

describe('reading a file written before one of the piece’s facets was added', () => {
  const sincePage = (): PieceDocument =>
    aPiece({
      facets: [
        aSummary('the app’s own'),
        { label: 'Page', text: 'the app’s own page', addedLater: true },
      ],
    });
  const beforePage = `${theFrontmatter}## One-sentence summary\nMaren rows out\n`;

  it('reads the facet added later as empty', () => {
    expect(facetsIn(beforePage, sincePage())).toEqual(['Maren rows out', '']);
  });

  it('keeps each facet’s text in its place where the one added later is not the last', () => {
    const [summary, page] = sincePage().facets;
    const piece = aPiece({ facets: [page!, summary!] });

    expect(facetsIn(beforePage, piece)).toEqual(['', 'Maren rows out']);
  });

  it('reads the facet added later from a file that holds it', () => {
    expect(facetsIn(`${beforePage}## Page\nShe does not look back.\n`, sincePage())).toEqual([
      'Maren rows out',
      'She does not look back.',
    ]);
  });

  it.each([
    ['another heading after it', `${beforePage}## Page\nShe rows.\n## My notes\nmore\n`],
    ['its heading twice', `${beforePage}## Page\nShe rows.\n## Page\nShe rows back.\n`],
    ['its heading misspelt', `${beforePage}## Page \nShe rows.\n`],
    [
      'the facets in another order',
      `${theFrontmatter}## Page\nShe rows.\n## One-sentence summary\nMaren rows out\n`,
    ],
    ['no other heading', `${theFrontmatter}## Page\nShe rows.\n`],
  ])('refuses a file that holds the facet added later, with %s', (_, file) => {
    expect(facetsIn(file, sincePage())).toBeUndefined();
  });

  it('refuses a file missing a facet that was always there', () => {
    const piece = aPiece({
      facets: [...sincePage().facets, { label: 'Whose and where', text: '' }],
    });

    expect(facetsIn(beforePage, piece)).toBeUndefined();
  });
});

describe('the digest of a piece’s text', () => {
  it('is the SHA-256 of the text’s bytes, in hex', async () => {
    expect(await digestOf('Maren rows out')).toBe(
      'c059ac452e9fcd2ba73a74075fd9921092c116e90232d69ac851dc438f2182d3',
    );
  });
});

describe('the header read back from a piece file', () => {
  it('reads the frontmatter the app writes', () => {
    expect(headerIn(pieceFileText(aPiece()))).toEqual({
      id: 'a beat',
      definition: 'beat',
      parent: 'the story',
      order: 2,
    });
  });

  it('reads the root, which has no parent', () => {
    expect(headerIn(pieceFileText(aPiece({ parent: null })))?.parent).toBeNull();
  });

  it('reads a file saved with Windows line endings', () => {
    expect(headerIn(pieceFileText(aPiece()).replace(/\n/g, '\r\n'))?.id).toBe('a beat');
  });

  it.each([
    ['no frontmatter', '## One-sentence summary\nMaren rows out\n'],
    ['an ID that is not quoted', theFrontmatter.replace('"a beat"', 'a beat')],
    ['an empty ID', theFrontmatter.replace('"a beat"', '""')],
    ['a parent that is a number', theFrontmatter.replace('"the story"', '3')],
    ['an order that is not a number', theFrontmatter.replace('order: 2', 'order: two')],
    [
      'a line out of place',
      theFrontmatter.replace('definition: "beat"\n', '') + 'definition: "beat"\n',
    ],
  ])('reads nothing from a file with %s', (_, text) => {
    expect(headerIn(text)).toBeUndefined();
  });
});
