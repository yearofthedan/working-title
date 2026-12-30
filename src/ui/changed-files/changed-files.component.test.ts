import { describe, expect, it } from 'vite-plus/test';
import type { ChangedPiece } from '../../application/project/project';
import { vitestBrowserDriver } from '../test-helpers/vitest-browser.driver';
import { changedFilesWriterOn } from './changed-files.dsl';
import { mountTheChangedFiles } from './changed-files.harness';
import { theChangedFiles } from './changed-files.page-object';

const writer = changedFilesWriterOn(vitestBrowserDriver());

const aChangedPiece = (id: string, name: string): ChangedPiece => ({
  id,
  name,
  text: '## One-sentence summary\n',
  usable: true,
});

const changedOne = aChangedPiece('beat-1', 'Beat 1');
const changedTwo = aChangedPiece('beat-2', 'Beat 2');

describe('the notice that files changed outside the app', () => {
  it('names the one piece whose file changed, with Compare opening it', async () => {
    const compared: string[] = [];
    const notice = mountTheChangedFiles();

    notice.show([changedTwo], (pieceId) => compared.push(pieceId));

    await expect
      .element(theChangedFiles().notice)
      .toHaveTextContent('Beat 2’s file in your folder has changed. Compare');

    await writer.compares();

    expect(compared).toEqual(['beat-2']);
  });

  it('counts several changed files, with Compare opening the first', async () => {
    const compared: string[] = [];
    const notice = mountTheChangedFiles();

    notice.show([changedOne, changedTwo], (pieceId) => compared.push(pieceId));

    await expect
      .element(theChangedFiles().notice)
      .toHaveTextContent('2 files in your folder have changed. Compare');

    await writer.compares();

    expect(compared).toEqual(['beat-1']);
  });

  it('shows the notice only while a changed file is waiting for a choice', async () => {
    const notice = mountTheChangedFiles();
    await expect.element(theChangedFiles().notice).toBeEmptyDOMElement();

    notice.show([changedOne], () => undefined);
    await expect.element(theChangedFiles().compare).toBeInTheDocument();

    notice.show([], () => undefined);

    await expect.element(theChangedFiles().notice).toBeEmptyDOMElement();
  });
});
