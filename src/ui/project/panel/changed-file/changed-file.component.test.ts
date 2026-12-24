import { describe, expect, it, vi } from 'vite-plus/test';
import { vitestBrowserDriver } from '../../../test-helpers/vitest-browser.driver';
import { changedFileWriterOn, type ChangedFileWriter } from './changed-file.dsl';
import { aChangedFile, mountTheChangedFile } from './changed-file.harness';
import { theChangedFile } from './changed-file.page-object';

const writer = changedFileWriterOn(vitestBrowserDriver());

const theOptions: ReadonlyArray<{
  readonly chosen: (as: ChangedFileWriter) => Promise<void>;
  readonly choice: string;
  readonly saved: string;
  readonly failed: string;
}> = [
  {
    chosen: (as) => as.choosesToKeepMine(),
    choice: 'mine',
    saved: 'Beat 2 (from the folder).md',
    failed: 'Failed when keeping your version.',
  },
  {
    chosen: (as) => as.choosesToUseTheFile(),
    choice: 'file',
    saved: 'Beat 2 (from working-title).md',
    failed: 'Failed when keeping the file’s version.',
  },
];

describe('the file changed outside the app, beside the piece', () => {
  it('shows markup in the file as plain text, and lets the keyboard reach it', async () => {
    mountTheChangedFile();
    const block = theChangedFile();

    await expect.element(block.fileText).toMatchTextContent('<b>Maren burns the log</b>');
    await expect.element(block.fileText).toHaveAttribute('tabindex', '0');
    expect(block.bold.elements()).toHaveLength(0);
    expect(block.fields.elements()).toHaveLength(0);

    await writer.putsTheFocusOnTheFileText();

    await expect.element(block.fileText).toHaveFocus();
  });

  it('offers both versions where the file can be used', async () => {
    mountTheChangedFile();

    const block = theChangedFile();

    await expect.element(block.actions.keepMine).toBeInTheDocument();
    await expect.element(block.actions.useTheFiles).toBeInTheDocument();
  });

  it('offers only Keep mine where the file cannot be used, and says why', async () => {
    mountTheChangedFile({ ...aChangedFile, usable: false });

    const block = theChangedFile();

    await expect.element(block.actions.keepMine).toBeInTheDocument();
    await expect.element(block.actions.useTheFiles).not.toBeInTheDocument();
    await expect
      .element(block.message)
      .toHaveTextContent(
        'working-title can’t use this file as it’s laid out. Copy what you need into the piece.',
      );
  });

  it.each(theOptions)(
    'saves the other version and says so, taking "$choice", then hands the focus back to a field',
    async ({ chosen, choice, saved }) => {
      const chosenThe: string[] = [];
      const back = vi.fn();
      mountTheChangedFile(aChangedFile, {
        choose: (which) => {
          chosenThe.push(which);
          return Promise.resolve(saved);
        },
        afterChoosing: back,
      });
      const block = theChangedFile();

      await chosen(writer);

      await expect
        .element(block.message)
        .toHaveTextContent(`The other version is saved as “${saved}”.`);
      expect(chosenThe).toEqual([choice]);
      expect(block.actions.keepMine.elements()).toHaveLength(0);
      expect(block.actions.useTheFiles.elements()).toHaveLength(0);
      expect(block.heading.elements()).toHaveLength(0);
      expect(block.fileText.elements()).toHaveLength(0);
      expect(back).toHaveBeenCalledOnce();
    },
  );

  it('keeps the line it speaks in where the choice is made', async () => {
    mountTheChangedFile(aChangedFile, {
      choose: () => Promise.resolve('Beat 2 (from the folder).md'),
    });
    const block = theChangedFile();
    const message = block.message.element();
    const takenOut: Node[] = [];
    const watcher = new MutationObserver((records) => {
      for (const record of records) takenOut.push(...record.removedNodes);
    });
    watcher.observe(block.block.element(), { childList: true, subtree: true });

    await writer.choosesToKeepMine();
    await expect
      .element(block.message)
      .toHaveTextContent('The other version is saved as “Beat 2 (from the folder).md”.');
    watcher.disconnect();

    expect(block.message.element()).toBe(message);
    expect(takenOut).not.toContain(message);
  });

  it.each(theOptions)(
    'says choosing $choice failed, leaving the choice on screen',
    async (option) => {
      const back = vi.fn();
      mountTheChangedFile(aChangedFile, {
        choose: () => Promise.reject(new Error('the disk went away')),
        afterChoosing: back,
      });

      const block = theChangedFile();
      await option.chosen(writer);

      await expect.element(block.failure).toHaveTextContent(option.failed);
      await expect.element(block.actions.keepMine).toBeInTheDocument();
      await expect.element(block.actions.useTheFiles).toBeInTheDocument();
      expect(back).not.toHaveBeenCalled();
    },
  );
});
