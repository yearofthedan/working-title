import { describe, expect, it } from 'vite-plus/test';
import { vitestBrowserDriver } from '../test-helpers/vitest-browser.driver';
import { appActionsWriterOn } from './app-actions.dsl';
import { aFieldWithTheFocusAboveTheActions, mountTheActions } from './app-actions.harness';
import { theAppActions } from './app-actions.page-object';

const writer = appActionsWriterOn(vitestBrowserDriver());

describe('the app actions', () => {
  it('offers to hide help while help is shown, and to show it while it is hidden', async () => {
    const shown: boolean[] = [];
    mountTheActions({ showHelp: (on) => shown.push(on) });
    await expect.element(theAppActions().hideHelp).toBeVisible();

    await writer.hidesHelp();

    await expect.element(theAppActions().showHelp).toBeVisible();
    await expect.element(theAppActions().hideHelp).not.toBeInTheDocument();

    await writer.showsHelp();

    await expect.element(theAppActions().hideHelp).toBeVisible();
    expect(shown).toEqual([false, true]);
  });

  it('offers to show help where the writer left it hidden', async () => {
    mountTheActions({ helpShown: false });

    await expect.element(theAppActions().showHelp).toBeVisible();
  });

  it('folds down to its arrow, and opens again', async () => {
    const folded: boolean[] = [];
    mountTheActions({ fold: (on) => folded.push(on) });
    const { arrow, hideHelp } = theAppActions();
    await expect.element(arrow).toHaveAttribute('aria-expanded', 'true');
    await expect.element(arrow).toHaveAttribute('title', 'Fold away');

    await writer.foldsTheActions();

    await expect.element(arrow).toHaveAttribute('aria-expanded', 'false');
    await expect.element(arrow).toHaveAttribute('title', 'Open');
    await expect.element(arrow).toBeVisible();
    await expect.element(hideHelp).not.toBeVisible();

    await writer.opensTheActions();

    await expect.element(arrow).toHaveAttribute('aria-expanded', 'true');
    await expect.element(arrow).toHaveAttribute('title', 'Fold away');
    await expect.element(hideHelp).toBeVisible();
    expect(folded).toEqual([true, false]);
  });

  it('starts folded where the writer left it folded', async () => {
    mountTheActions({ folded: true });

    await expect.element(theAppActions().arrow).toHaveAttribute('aria-expanded', 'false');
    await expect.element(theAppActions().hideHelp).not.toBeVisible();
  });

  it('moves the focus to the arrow when it folds away the button that held it', async () => {
    mountTheActions();
    await writer.putsTheFocusOnHideHelp();

    await writer.foldsTheActions();

    await expect.element(theAppActions().arrow).toHaveFocus();
  });

  it('leaves the cursor in the field the writer is in when either button is clicked', async () => {
    mountTheActions();
    const field = aFieldWithTheFocusAboveTheActions();

    await writer.hidesHelp();

    await expect.element(theAppActions().showHelp).toBeVisible();
    await expect.element(field).toHaveFocus();

    await writer.foldsTheActions();

    await expect.element(theAppActions().showHelp).not.toBeVisible();
    await expect.element(field).toHaveFocus();
  });
});
