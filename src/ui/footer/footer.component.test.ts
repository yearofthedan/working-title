import { describe, expect, it } from 'vite-plus/test';
import { vitestBrowserDriver } from '../test-helpers/vitest-browser.driver';
import { footerWriterOn } from './footer.dsl';
import { aFieldWithTheFocusAboveTheFooter, mountTheFooter } from './footer.harness';
import { theFooter } from './footer.page-object';

const writer = footerWriterOn(vitestBrowserDriver());

describe('the footer', () => {
  it('offers to hide help while help is shown, and to show it while it is hidden', async () => {
    const shown: boolean[] = [];
    mountTheFooter({ showHelp: (on) => shown.push(on) });
    await expect.element(theFooter().hideHelp).toBeVisible();

    await writer.hidesHelp();

    await expect.element(theFooter().showHelp).toBeVisible();
    await expect.element(theFooter().hideHelp).not.toBeInTheDocument();

    await writer.showsHelp();

    await expect.element(theFooter().hideHelp).toBeVisible();
    expect(shown).toEqual([false, true]);
  });

  it('offers to show help where the writer left it hidden', async () => {
    mountTheFooter({ helpShown: false });

    await expect.element(theFooter().showHelp).toBeVisible();
  });

  it('folds down to its arrow, and opens again', async () => {
    const folded: boolean[] = [];
    mountTheFooter({ fold: (on) => folded.push(on) });
    const { actions, hideHelp } = theFooter();
    await expect.element(actions).toHaveAttribute('aria-expanded', 'true');
    await expect.element(actions).toHaveAttribute('title', 'Fold away');

    await writer.foldsTheFooter();

    await expect.element(actions).toHaveAttribute('aria-expanded', 'false');
    await expect.element(actions).toHaveAttribute('title', 'Open');
    await expect.element(actions).toBeVisible();
    await expect.element(hideHelp).not.toBeVisible();

    await writer.opensTheFooter();

    await expect.element(actions).toHaveAttribute('aria-expanded', 'true');
    await expect.element(actions).toHaveAttribute('title', 'Fold away');
    await expect.element(hideHelp).toBeVisible();
    expect(folded).toEqual([true, false]);
  });

  it('starts folded where the writer left it folded', async () => {
    mountTheFooter({ folded: true });

    await expect.element(theFooter().actions).toHaveAttribute('aria-expanded', 'false');
    await expect.element(theFooter().hideHelp).not.toBeVisible();
  });

  it('moves the focus to the arrow when it folds away the button that held it', async () => {
    mountTheFooter();
    await writer.putsTheFocusOnHideHelp();

    await writer.foldsTheFooter();

    await expect.element(theFooter().actions).toHaveFocus();
  });

  it('leaves the cursor in the field the writer is in when either button is clicked', async () => {
    mountTheFooter();
    const field = aFieldWithTheFocusAboveTheFooter();

    await writer.hidesHelp();

    await expect.element(theFooter().showHelp).toBeVisible();
    await expect.element(field).toHaveFocus();

    await writer.foldsTheFooter();

    await expect.element(theFooter().showHelp).not.toBeVisible();
    await expect.element(field).toHaveFocus();
  });
});
