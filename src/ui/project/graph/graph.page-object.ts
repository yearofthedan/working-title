import * as browser from 'vite-plus/test/browser';
import type { Locator } from 'vite-plus/test/browser';
import { inThePage, partsOf, theCard } from './card/card.page-object';
import { type Look } from './graph';

type Drawing = Look | 'sibling';

export const everyCard = (): HTMLElement[] =>
  inThePage(browser.page.getByRole('group', { includeHidden: true }).elements());

export const blurTheFocus = (): void => {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
};

export const theBodyHolds = (): readonly string[] =>
  [...document.body.children].map((child) => child.tagName.toLowerCase());

export const altKeySeenFor = async (key: string, what: () => Promise<void>): Promise<boolean[]> => {
  const seen: boolean[] = [];
  const watch = (event: KeyboardEvent): void => {
    if (event.key === key) seen.push(event.altKey);
  };
  document.addEventListener('keydown', watch);
  try {
    await what();
  } finally {
    document.removeEventListener('keydown', watch);
  }
  return seen;
};

export const buttonsFocused = async (what: () => Promise<void>): Promise<string[]> => {
  const focused: string[] = [];
  const watch = (event: FocusEvent): void => {
    if (event.target instanceof HTMLElement && event.target.closest('button') !== null) {
      focused.push(event.target.textContent ?? '');
    }
  };
  document.addEventListener('focusin', watch);
  try {
    await what();
  } finally {
    document.removeEventListener('focusin', watch);
  }
  return focused;
};

export const scrollingThroughout = async (
  passTime: () => void,
  what: () => Promise<void>,
): Promise<boolean[]> => {
  const seen: boolean[] = [];
  const watch = (event: PointerEvent): void => {
    if (event.buttons === 0) return;
    passTime();
    seen.push(document.querySelector('.graph.scrolling') !== null);
  };
  document.addEventListener('pointermove', watch);
  try {
    await what();
  } finally {
    document.removeEventListener('pointermove', watch);
  }
  return seen;
};

const groups = (): Locator => browser.page.getByRole('group', { includeHidden: true });
const toolbars = (): Locator => browser.page.getByRole('toolbar', { includeHidden: true });
// shortcut: a row label is drawn out of the accessibility tree on purpose, so it has no role or name to find it by; upgrade when a label carries a role of its own.
const labels = (): Locator => browser.page.getByElement('.row-label');

export const everyLabel = (): HTMLElement[] => inThePage(labels().elements());

const theCurrentPiece = (): Locator => browser.page.getByElement('[aria-current="location"]');

const looks: Readonly<Record<Drawing, () => Locator>> = {
  current: () => groups().and(theCurrentPiece()),
  hidden: () => groups().and(browser.page.getByElement('[inert]')),
  sibling: () =>
    toolbars()
      .filter({ has: theCurrentPiece() })
      .getByRole('group', { includeHidden: true })
      .and(browser.page.getByElement(':not([aria-current])')),
  card: () =>
    toolbars().filter({ hasNot: theCurrentPiece() }).getByRole('group', { includeHidden: true }),
};

export const holdsTheFocus = (part: Locator): boolean =>
  part.elements().some((element) => element.contains(document.activeElement));

export const theGraph = () => ({
  pane: browser.page.getByRole('main'),
  scrolling: browser.page.getByElement('.graph.scrolling'),
  label: (words: string): Locator => labels().getByText(words, { exact: true }),
  look: (look: Drawing): Locator => looks[look](),
  card: (look: Drawing, name: string) =>
    partsOf(
      looks[look]().and(
        browser.page.getByRole('group', { name, exact: true, includeHidden: true }),
      ),
    ),
  piece: theCard,
  on: (look: Drawing) => partsOf(looks[look]()),
});
