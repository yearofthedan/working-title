import { describe, expect, it } from 'vite-plus/test';
import type { PieceDocument } from './projects-folder';
import { digestOf, pieceFileText } from './piece-file';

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

  it('keeps a line that reads as a heading as the writer wrote it', () => {
    expect(pieceFileText(aPiece({ facets: [aSummary('## Page\nMaren rows out.')] }))).toBe(
      `${theFrontmatter}## One-sentence summary\n## Page\nMaren rows out.\n`,
    );
  });
});

describe('the digest of a piece’s text', () => {
  it('is the SHA-256 of the text’s bytes, in hex', async () => {
    expect(await digestOf('Maren rows out.')).toBe(
      '98298adc908045b8c277c6ebecb9ec4eb131565c161c70b73ec5f79e26ed1278',
    );
  });
});
