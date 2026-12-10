import { describe, expect, it } from 'vite-plus/test';
import { utils } from 'vite-plus/test/browser';
import { parsing, printing } from '../../test-helpers/drivers/aria-tree';
import { linesOf, marksIn } from '../../test-helpers/drivers/driver';
import {
  aPageFocusedOnSomethingUnnamed,
  aPageWithAPathAndACard,
} from '../../test-helpers/staging/staging';
import { vitestBrowserDriver } from './vitest-browser.driver';

describe('reading a tree while something unnamed holds focus', () => {
  const theDriver = () => vitestBrowserDriver(undefined, 'page');

  it('reads it unmarked, since the step asserted no focus', async () => {
    aPageFocusedOnSomethingUnnamed();

    expect(printing(await theDriver().tree(false))).toEqual(['- paragraph']);
  });

  it('refuses it where the tree is marked', async () => {
    aPageFocusedOnSomethingUnnamed();

    await expect(theDriver().tree(true)).rejects.toThrow(
      'the element that holds focus is one whose role or name this reader cannot read: name it in the roles marksIn reads',
    );
  });
});

describe('reading the marks the page holds', () => {
  it('skips a piece the page holds as current outside the root it is given', () => {
    const main = aPageWithAPathAndACard();

    expect(marksIn(main).current).toEqual([]);
    expect(marksIn(main.ownerDocument.body).current).toEqual([
      {
        element: { role: 'listitem', name: 'Beat 1' },
        inside: { role: 'navigation', name: 'Where you are' },
      },
    ]);
  });

  it('marks a focused path button, whose listed item the tree prints unnamed', async () => {
    aPageWithAPathAndACard();
    const driver = vitestBrowserDriver(undefined, 'page');

    await driver.focus('button', 'The story');

    expect(printing(await driver.tree(true))).toContain('      - button "The story" [active]');
  });

  it('leaves a focus outside the root it reads out of the marks', async () => {
    aPageWithAPathAndACard();
    const driver = vitestBrowserDriver(undefined, 'main');

    await driver.focus('button', 'The story');

    expect(printing(await driver.tree(true))).not.toContain('The story');
  });

  it('reads a snapshot of the live page and prints it back as it reads', () => {
    const main = aPageWithAPathAndACard();
    const lines = linesOf(utils.aria.renderAriaTree(utils.aria.generateAriaTree(main)));

    expect(lines.length).toBeGreaterThan(0);
    expect(printing(parsing(lines))).toEqual(lines);
  });
});
