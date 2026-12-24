import type { PieceDocument } from './projects-folder';

const frontmatter = (piece: PieceDocument): string =>
  `---\nid: ${JSON.stringify(piece.id)}\ndefinition: ${JSON.stringify(piece.definition)}\nparent: ${JSON.stringify(piece.parent)}\norder: ${piece.order}\n---\n`;

const aHeadingLine = /^\\*## /;

const escaped = (text: string): string =>
  text
    .split('\n')
    .map((line) => (aHeadingLine.test(line) ? `\\${line}` : line))
    .join('\n');

const unescaped = (text: string): string =>
  text
    .split('\n')
    .map((line) => (/^\\+## /.test(line) ? line.slice(1) : line))
    .join('\n');

const facet = (facet: PieceDocument['facets'][number]): string =>
  `## ${facet.label}\n${facet.text === '' ? '' : `${escaped(facet.text)}\n`}`;

export const pieceFileText = (piece: PieceDocument): string =>
  frontmatter(piece) + piece.facets.map(facet).join('');

const normalised = (text: string): string => {
  const lineEndings = text.replace(/\r\n/g, '\n');
  return lineEndings.endsWith('\n') ? lineEndings : `${lineEndings}\n`;
};

export const facetsIn = (text: string, document: PieceDocument): string[] | undefined => {
  const normal = normalised(text);
  const read: { label: string; text: string }[] = [];
  let at = 0;
  let previous: PieceDocument['facets'][number] | undefined;
  for (const facet of document.facets) {
    const heading = `## ${facet.label}\n`;
    let found = normal.indexOf(heading, at);
    while (found > 0 && normal[found - 1] !== '\n') found = normal.indexOf(heading, found + 1);
    if (found === -1) return undefined;
    if (previous !== undefined)
      read.push({
        label: previous.label,
        text: unescaped(normal.slice(at, found).slice(0, -1)),
      });
    previous = facet;
    at = found + heading.length;
  }
  if (previous !== undefined)
    read.push({ label: previous.label, text: unescaped(normal.slice(at).slice(0, -1)) });

  return pieceFileText({ ...document, facets: read }) === normal
    ? read.map((entry) => entry.text)
    : undefined;
};

export const digestOf = async (text: string): Promise<string> => {
  const hashed = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hashed), (byte) => byte.toString(16).padStart(2, '0')).join('');
};
