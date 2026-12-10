import { same, type Named } from './narrowing';

export interface AriaNode {
  readonly role: string;
  readonly name?: string;
  readonly text?: string;
  readonly level?: number;
  readonly quoted: boolean;
  readonly attributes: readonly string[];
  readonly current: boolean;
  readonly focused: boolean;
  readonly children: readonly AriaNode[];
}

export interface Focus {
  readonly element: Named | undefined;
  readonly inside: Named | undefined;
}

export interface Marks {
  readonly focus?: Focus;
  readonly current: readonly Focus[];
}

const bracketed = /\[([^\]]*)\]/g;

const bracketsIn = (brackets: string): readonly string[] => {
  const found: string[] = [];
  for (const at of brackets.matchAll(bracketed)) found.push(at[1]);
  return found;
};

const unreadable = (line: string): string => `"${line}" is not a line of a printed tree`;

const aQuotedKey = /^'((?:[^']|'')*)'(.*)$/;
const aPlainKey = /^([\w-]+)(?: "((?:[^"\\]|\\.)*)")?((?: \[[^\]]*\])*)/;

const nodeIn = (line: string, children: AriaNode[]): AriaNode => {
  const found = /^(\s*)- (.*)$/.exec(line);
  if (found === null) throw new Error(unreadable(line));
  const head: string = found[2];
  // shortcut: the key is wrapped in single quotes, a `'` inside it doubled, when a name holds ": ", "{}" or another YAML special; read back as printed rather than re-derived.
  const quotedKey = aQuotedKey.exec(head);
  const key = quotedKey === null ? head : quotedKey[1].replaceAll("''", "'");
  const plain = aPlainKey.exec(key);
  if (plain === null) throw new Error(unreadable(line));
  const role: string = plain[1];
  const nameToken: string | undefined = plain[2];
  const brackets: string = plain[3];
  if (quotedKey !== null && key.slice(plain[0].length) !== '') throw new Error(unreadable(line));
  const tail = quotedKey === null ? key.slice(plain[0].length) : quotedKey[2];
  if (tail !== '' && !tail.startsWith(':')) throw new Error(unreadable(line));
  const inBrackets = bracketsIn(brackets);
  const theLevel = inBrackets.find((at) => at.startsWith('level='));
  return {
    role,
    name: nameToken === undefined ? undefined : String(JSON.parse(`"${nameToken}"`)),
    text: tail === '' ? undefined : tail.startsWith(': ') ? tail.slice(2) : tail.slice(1),
    level: theLevel === undefined ? undefined : Number(theLevel.slice('level='.length)),
    quoted: quotedKey !== null,
    attributes: inBrackets,
    current: inBrackets.includes('current'),
    focused: inBrackets.includes('active'),
    children,
  };
};

export const parsing = (lines: readonly string[]): readonly AriaNode[] => {
  const roots: AriaNode[] = [];
  const open: { readonly depth: number; readonly children: AriaNode[] }[] = [];
  for (const line of lines) {
    const depth = (line.length - line.trimStart().length) / 2;
    while ((open.at(-1)?.depth ?? -1) >= depth) open.pop();
    const parent = open.at(-1);
    if (depth !== (parent?.depth ?? -1) + 1) {
      throw new Error(unreadable(line));
    }
    const children: AriaNode[] = [];
    const node = nodeIn(line, children);
    if (parent === undefined) roots.push(node);
    else parent.children.push(node);
    open.push({ depth, children });
  }
  return roots;
};

const lineFor = (node: AriaNode, depth: number): string => {
  const key =
    node.role +
    (node.name === undefined ? '' : ` ${JSON.stringify(node.name)}`) +
    (node.focused && !node.attributes.includes('active') ? ' [active]' : '') +
    (node.current && !node.attributes.includes('current') ? ' [current]' : '') +
    node.attributes.map((at) => ` [${at}]`).join('');
  const colon = node.text === undefined ? '' : ':';
  const text = node.text === undefined || node.text === '' ? '' : ` ${node.text}`;
  return `${'  '.repeat(depth)}- ${node.quoted ? `'${key.replaceAll("'", "''")}'` : key}${colon}${text}`;
};

const linesFor = (nodes: readonly AriaNode[], depth: number): readonly string[] =>
  nodes.flatMap((node) => [lineFor(node, depth), ...linesFor(node.children, depth + 1)]);

export const printing = (nodes: readonly AriaNode[]): readonly string[] => linesFor(nodes, 0);

interface Standing {
  readonly node: AriaNode;
  readonly inside: Named | undefined;
}

const everywhere = (nodes: readonly AriaNode[], inside?: Named): readonly Standing[] =>
  nodes.flatMap((node) => [
    { node, inside },
    ...everywhere(
      node.children,
      node.name === undefined ? inside : { role: node.role, name: node.name },
    ),
  ]);

const rebuilt = (
  nodes: readonly AriaNode[],
  focused: ReadonlySet<AriaNode>,
  current: ReadonlySet<AriaNode>,
): readonly AriaNode[] =>
  nodes.map((node) => ({
    ...node,
    focused: node.focused || focused.has(node),
    current: node.current || current.has(node),
    children: rebuilt(node.children, focused, current),
  }));

type Holding = 'current' | 'focused';

// shortcut: an element the page marks as current or focused is placed by the chain of named ancestors a printed line shows, so a piece printed unnamed is read by its text, which the two runners print differently; upgrade when a runner prints a stable name for it.
export const merging = (nodes: readonly AriaNode[], marks: Marks): readonly AriaNode[] => {
  const standing = everywhere(nodes);
  const focused = new Set<AriaNode>();
  const current = new Set<AriaNode>();
  const placing = (focus: Focus, holding: string, flag: Holding): void => {
    const { element, inside } = focus;
    if (element === undefined) {
      throw new Error(
        `the element that holds ${holding} is one whose role or name this reader cannot read: name it in the roles marksIn reads`,
      );
    }
    const named = `${element.role} "${element.name}"${inside === undefined ? '' : ` in ${inside.role} "${inside.name}"`}`;
    const candidates = standing.filter(
      (at) =>
        at.node.role === element.role &&
        (at.node.name === undefined
          ? at.node.text?.endsWith(element.name) === true
          : at.node.name === element.name) &&
        same(at.inside, inside),
    );
    const [only] = candidates;
    if (only === undefined) {
      throw new Error(
        `no line reads ${named}, so a tree holding ${holding} would print as one that does not`,
      );
    }
    if (candidates.length > 1) {
      throw new Error(
        `${named} reads in ${candidates.length} lines, so a tree holding ${holding} cannot say which`,
      );
    }
    if (flag === 'current') current.add(only.node);
    else focused.add(only.node);
  };
  if (marks.focus !== undefined) placing(marks.focus, 'focus', 'focused');
  for (const at of marks.current) placing(at, 'the current piece', 'current');
  return rebuilt(nodes, focused, current);
};
