import type { PieceDocument } from '../ports/projects-folder';

const frontmatter = (piece: PieceDocument): string =>
  `---\nid: ${JSON.stringify(piece.id)}\ndefinition: ${JSON.stringify(piece.definition)}\nparent: ${JSON.stringify(piece.parent)}\norder: ${piece.order}\n---\n`;

const facet = (facet: PieceDocument['facets'][number]): string =>
  `## ${facet.label}\n${facet.text === '' ? '' : `${facet.text}\n`}`;

export const pieceFileText = (piece: PieceDocument): string =>
  frontmatter(piece) + piece.facets.map(facet).join('');
