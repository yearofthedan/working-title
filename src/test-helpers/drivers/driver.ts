import type { AriaNode, Focus, Marks } from './aria-tree';
import { type Named, type Role } from './narrowing';

export interface Within {
  readonly role: Role;
  readonly name: string;
}

export interface Held extends Within {
  readonly within?: Within;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface DragPoints {
  readonly from: Point;
  readonly onto: Point;
}

export interface Opening {
  fresh(): Promise<void>;
  reopen(): Promise<void>;
}

export const settled = async (): Promise<void> => {
  document.body.offsetWidth;
  await Promise.allSettled(document.getAnimations().map((animation) => animation.finished));
};

export const stepsInADrag = 10;

export const farEnoughToReachTheEnd = 1_000_000;

export interface Driver {
  reload?(): Promise<void>;
  press(key: string): Promise<void>;
  click(role: Role, name: string, within?: Within, at?: Point, times?: number): Promise<void>;
  focus(role: Role, name: string, within?: Within): Promise<void>;
  hover(role: Role, name: string, within?: Within): Promise<void>;
  scrollToTheEnd(role: Role, name: string, within?: Within): Promise<void>;
  scrollSideways(role: Role, name: string, dx: number, within?: Within): Promise<void>;
  drag(from: Held, onto: Within, at?: DragPoints): Promise<void>;
  rightPress(on: Held, releasedOver: Within): Promise<void>;
  type(text: string, label: string, within?: Within): Promise<void>;
  clickAway(): Promise<void>;
  value(label: string, within: Within): Promise<string>;
  focusIs(role: Role, name: string, within?: Within): Promise<boolean>;
  tree(markFocus?: boolean): Promise<readonly AriaNode[]>;
}

export interface ReloadingDriver extends Driver {
  reload(): Promise<void>;
}

interface Clickable {
  click(options?: { readonly position?: Point; readonly clickCount?: number }): Promise<void>;
}

interface Found extends Clickable {
  first(): Clickable & { fill(text: string): Promise<void> };
}

export interface Finds {
  getByLabel(text: RegExp): Found;
  getByRole(role: Role, options: { name: RegExp }): Finds & Clickable;
}

export const wholeNameAnyCase = (name: string): RegExp =>
  new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');

const rootIn = (page: Finds, within?: Within): Finds =>
  within === undefined
    ? page
    : page.getByRole(within.role, { name: wholeNameAnyCase(within.name) });

export const clicking =
  (page: Finds): Driver['click'] =>
  async (role, name, within, at, times) => {
    await rootIn(page, within)
      .getByRole(role, { name: wholeNameAnyCase(name) })
      .click(
        at === undefined && times === undefined
          ? undefined
          : {
              ...(at === undefined ? {} : { position: at }),
              ...(times === undefined ? {} : { clickCount: times }),
            },
      );
  };

export const typing =
  (page: Finds): Driver['type'] =>
  async (text, label, within) => {
    const field = rootIn(page, within).getByLabel(wholeNameAnyCase(label)).first();
    await field.click();
    await field.fill(text);
  };

export const linesOf = (tree: string): readonly string[] =>
  tree.replace(/^\n/, '').replace(/\n$/, '').split('\n');

// shortcut: the roles and the name sources below are the markup the app renders today; anything else throws, so add it here then
export const marksIn = (root: Element = document.body): Marks => {
  const roles: Readonly<Record<string, string>> = {
    ASIDE: 'complementary',
    BUTTON: 'button',
    FIELDSET: 'group',
    H1: 'heading',
    H2: 'heading',
    H3: 'heading',
    H4: 'heading',
    H5: 'heading',
    H6: 'heading',
    LI: 'listitem',
    MAIN: 'main',
    NAV: 'navigation',
    TEXTAREA: 'textbox',
  };

  const named = (element: Element): Named | undefined => {
    const role = element.getAttribute('role') ?? roles[element.tagName];
    if (role === undefined) return undefined;
    const label = element.getAttribute('aria-label');
    const labelledby = element.getAttribute('aria-labelledby');
    const namedBy = labelledby === null ? null : element.ownerDocument.getElementById(labelledby);
    const legend = [...element.children].find((child) => child.tagName === 'LEGEND');
    const labels =
      element instanceof HTMLTextAreaElement || element instanceof HTMLInputElement
        ? element.labels
        : null;
    const name = (
      label ??
      namedBy?.textContent ??
      legend?.textContent ??
      labels?.[0]?.textContent ??
      element.textContent ??
      ''
    ).trim();
    return name === '' ? undefined : { role, name };
  };

  // shortcut: the renderers print a listed item unnamed, so it names no line a mark could be placed on; anything else they print named, so add it here then.
  const unnamedRoles: Readonly<Record<string, true>> = { listitem: true };

  const namedAround = (at: Element): Named | undefined => {
    for (
      let above = at.parentElement;
      above !== null && above !== root;
      above = above.parentElement
    ) {
      const inside = named(above);
      if (inside !== undefined && unnamedRoles[inside.role] !== true) return inside;
    }
    return undefined;
  };

  const marksOf = (at: Element | null | undefined): Focus | undefined => {
    if (at === null || at === undefined || at === root || !root.contains(at)) return undefined;
    return { element: named(at), inside: namedAround(at) };
  };

  return {
    focus: marksOf(document.activeElement),
    // shortcut: neither runner prints aria-current, so the pieces the page holds as current are read from the document rather than by role or label; upgrade when a runner's snapshot prints it.
    current: [...root.querySelectorAll('[aria-current="location"]')].flatMap((at) => {
      const mark = marksOf(at);
      return mark === undefined ? [] : [mark];
    }),
  };
};
