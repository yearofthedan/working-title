import type { PieceDocument } from './projects-folder';

const frontmatter = (piece: PieceDocument): string =>
  `---\nid: ${JSON.stringify(piece.id)}\ndefinition: ${JSON.stringify(piece.definition)}\nparent: ${JSON.stringify(piece.parent)}\norder: ${piece.order}\n---\n`;

const facet = (facet: PieceDocument['facets'][number]): string =>
  `## ${facet.label}\n${facet.text === '' ? '' : `${facet.text}\n`}`;

export const pieceFileText = (piece: PieceDocument): string =>
  frontmatter(piece) + piece.facets.map(facet).join('');

export const digestOf = async (text: string): Promise<string> => {
  const hashed = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hashed), (byte) => byte.toString(16).padStart(2, '0')).join('');
};
