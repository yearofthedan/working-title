import { type Named } from './narrowing';

export interface AriaNode {
  readonly role: string;
  readonly name?: string;
  readonly text?: string;
  readonly level?: number;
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
  for (const at of brackets.matchAll(bracketed)) {
    const inner: string | undefined = at[1];
    if (inner !== undefined) found.push(inner);
  }
  return found;
};

const unreadable = (line: string): string => `"${line}" is not a line of a printed tree`;

const nodeIn = (line: string, children: AriaNode[]): AriaNode => {
  const found = /^(\s*)- ([\w-]+)(?: "([^"]*)")?((?: \[[^\]]*\])*)(.*)$/.exec(line);
  if (found === null) throw new Error(unreadable(line));
  const role: string = found[2];
  const name: string | undefined = found[3];
  const brackets: string = found[4];
  const rest: string = found[5];
  if (rest !== '' && !rest.startsWith(':')) {
    throw new Error(unreadable(line));
  }
  const inBrackets = bracketsIn(brackets);
  const theLevel = inBrackets.find((at) => /^level=\d+$/.test(at));
  return {
    role,
    ...(name === undefined ? {} : { name }),
    ...(rest === '' ? {} : { text: rest.slice(1).replace(/^ /, '') }),
    ...(theLevel === undefined ? {} : { level: Number(theLevel.slice('level='.length)) }),
    attributes: inBrackets.filter((at) => at !== theLevel && at !== 'active' && at !== 'current'),
    current: inBrackets.includes('current'),
    focused: inBrackets.includes('active'),
    children,
  };
};

export const parsing = (lines: readonly string[]): readonly AriaNode[] => {
  const roots: AriaNode[] = [];
  const open: { readonly depth: number; readonly children: AriaNode[] }[] = [];
  for (const line of lines) {
    const width = line.length - line.trimStart().length;
    if (width % 2 !== 0) throw new Error(unreadable(line));
    const depth = width / 2;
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
  const name = node.name === undefined ? '' : ` "${node.name}"`;
  const brackets = [
    ...(node.level === undefined ? [] : [`level=${node.level}`]),
    ...node.attributes,
    ...(node.focused ? ['active'] : []),
    ...(node.current ? ['current'] : []),
  ];
  const colon = node.text !== undefined || node.children.length > 0 ? ':' : '';
  const text = node.text === undefined || node.text === '' ? '' : ` ${node.text}`;
  return `${'  '.repeat(depth)}- ${node.role}${name}${brackets.map((at) => ` [${at}]`).join('')}${colon}${text}`;
};

const linesFor = (nodes: readonly AriaNode[], depth: number): readonly string[] =>
  nodes.flatMap((node) => [lineFor(node, depth), ...linesFor(node.children, depth + 1)]);

export const printing = (nodes: readonly AriaNode[]): readonly string[] => linesFor(nodes, 0);
