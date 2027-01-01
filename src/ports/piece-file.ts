import type { FacetHeading, PieceDocument } from './projects-folder';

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

const facetsLaidOutAs = (text: string, document: PieceDocument): string[] | undefined => {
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

const facetsBeforeAnyWasAdded = (text: string, document: PieceDocument): string[] | undefined => {
  const original = document.facets.filter(({ addedLater }) => addedLater !== true);
  const read = facetsLaidOutAs(text, { ...document, facets: original });
  return read && document.facets.map((facet) => read[original.indexOf(facet)] ?? '');
};

export const facetsIn = (text: string, document: PieceDocument): string[] | undefined =>
  facetsLaidOutAs(text, document) ?? facetsBeforeAnyWasAdded(text, document);

export interface PieceHeader {
  readonly id: string;
  readonly definition: string;
  readonly parent: string | null;
  readonly order: number;
}

const aHeader = /^---\nid: ([^\n]*)\ndefinition: ([^\n]*)\nparent: ([^\n]*)\norder: (\d+)\n---\n/;

const jsonIn = (written: string): unknown => {
  try {
    return JSON.parse(written);
  } catch {
    return undefined;
  }
};

export const headerIn = (text: string): PieceHeader | undefined => {
  const found = aHeader.exec(normalised(text));
  if (found === null) return undefined;
  const [, id, definition, parent, order] = found;
  const theId = jsonIn(id!);
  const theDefinition = jsonIn(definition!);
  const theParent = jsonIn(parent!);
  if (typeof theId !== 'string' || theId === '' || typeof theDefinition !== 'string')
    return undefined;
  if (theParent !== null && typeof theParent !== 'string') return undefined;
  return { id: theId, definition: theDefinition, parent: theParent, order: Number(order) };
};

export interface PieceRead {
  readonly header: PieceHeader;
  readonly facets: readonly string[] | undefined;
  readonly digest: string;
}

const decoded = (bytes: Uint8Array): { readonly text: string; readonly strict: boolean } => {
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), strict: true };
  } catch {
    return { text: new TextDecoder().decode(bytes), strict: false };
  }
};

export const pieceRead = async (
  blob: Blob,
  directory: string,
  stem: string,
  headings: readonly FacetHeading[],
): Promise<PieceRead | undefined> => {
  const { text, strict } = decoded(new Uint8Array(await blob.arrayBuffer()));
  const header = headerIn(text);
  if (header === undefined) return undefined;
  const document = {
    directory,
    stem,
    ...header,
    facets: headings.map((heading) => ({ ...heading, text: '' })),
  };
  return {
    header,
    facets: strict ? facetsIn(text, document) : undefined,
    digest: await digestOf(text),
  };
};

export const digestOf = async (text: string): Promise<string> => {
  const hashed = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hashed), (byte) => byte.toString(16).padStart(2, '0')).join('');
};
