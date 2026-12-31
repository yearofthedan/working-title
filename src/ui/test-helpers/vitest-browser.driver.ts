import * as browser from 'vite-plus/test/browser';
import { merging, parsing, type AriaNode } from '../../test-helpers/drivers/aria-tree';
import {
  clicking,
  farEnoughToReachTheEnd,
  linesOf,
  marksIn,
  settled,
  stepsInADrag,
  typing,
  wholeNameAnyCase,
  type Driver,
  type Within,
} from '../../test-helpers/drivers/driver';
import type { Role } from '../../test-helpers/drivers/narrowing';

declare module 'vite-plus/test/browser' {
  interface LocatorSelectors {
    getByLabel(text: string | RegExp): browser.Locator;
  }
}

browser.locators.extend({
  getByLabel(text) {
    return this.getByLabelText(text);
  },
});

const { utils } = browser;

const keysFor = (key: string): string => {
  const [modifier, rest] = key.length > 1 ? key.split('+') : [key];
  if (rest !== undefined && modifier !== '') return `{${modifier}>}{${rest}}{/${modifier}}`;
  return key.length === 1 && key !== key.toLowerCase() ? `{Shift>}${key}{/Shift}` : `{${key}}`;
};

export const vitestBrowserDriver = (graph?: string, reads: 'main' | 'page' = 'main'): Driver => {
  const main =
    graph === undefined
      ? browser.page.getByRole('main')
      : browser.page.getByRole('main', { name: wholeNameAnyCase(graph) });
  const root = (): Element => (reads === 'page' ? document.body : main.element());
  const within = graph === undefined ? browser.page : main;
  const rootIn = (group?: Within) =>
    group === undefined
      ? within
      : within.getByRole(group.role, { name: wholeNameAnyCase(group.name) });
  const found = (role: Role, name: string, group?: Within) =>
    rootIn(group).getByRole(role, { name: wholeNameAnyCase(name) });
  const tree = async (markFocus = false): Promise<readonly AriaNode[]> => {
    await settled();
    const { focus, current } = marksIn(root());
    return merging(
      parsing(linesOf(utils.aria.renderAriaTree(utils.aria.generateAriaTree(root())))),
      { focus: markFocus ? focus : undefined, current },
    );
  };
  return {
    press: async (key) => {
      await browser.userEvent.keyboard(keysFor(key));
    },
    click: clicking(within),
    focus: async (role, name, group) => {
      const element = found(role, name, group).element();
      if (!(element instanceof HTMLElement))
        throw new Error('the focused element is not an HTMLElement');
      element.focus();
    },
    hover: async (role, name, group) => {
      await found(role, name, group).hover();
    },
    scrollToTheEnd: async (role, name, group) => {
      await found(role, name, group).wheel({ delta: { y: farEnoughToReachTheEnd } });
    },
    scrollSideways: async (role, name, dx, group) => {
      await found(role, name, group).wheel({ delta: { x: dx } });
    },
    drag: async (from, onto, at) => {
      await browser.userEvent.dragAndDrop(
        found(from.role, from.name, from.within),
        found(onto.role, onto.name),
        {
          steps: stepsInADrag,
          ...(at === undefined ? {} : { sourcePosition: at.from, targetPosition: at.onto }),
        },
      );
    },
    rightPress: async (on, releasedOver) => {
      await found(on.role, on.name, on.within).hover();
      await browser.commands.holdTheRightButton();
      await found(releasedOver.role, releasedOver.name).hover();
      await browser.commands.letGoOfTheRightButton();
    },
    type: typing(within),
    clickAway: async () => {
      await browser.userEvent.click(browser.page.getByRole('banner').first());
    },
    value: async (label, group) => {
      const element = rootIn(group).getByLabel(wholeNameAnyCase(label)).first().element();
      if (!(element instanceof HTMLTextAreaElement))
        throw new Error('the value read is not a field the writer types in');
      return element.value;
    },
    focusIs: async (role, name, group) =>
      found(role, name, group).first().element() === document.activeElement,
    tree,
  };
};
