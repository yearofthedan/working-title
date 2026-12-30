import { describe, expect, it } from 'vite-plus/test';
import { vitestBrowserDriver } from '../test-helpers/vitest-browser.driver';
import { openedFromTheFolderWriterOn } from './opened-from-the-folder.dsl';
import { mountOpenedFromTheFolder } from './opened-from-the-folder.harness';
import { theOpenedFromTheFolder } from './opened-from-the-folder.page-object';

const writer = openedFromTheFolderWriterOn(vitestBrowserDriver());

describe('the notification about what opened from the folder', () => {
  it('empties itself of every line when the writer clicks Dismiss', async () => {
    mountOpenedFromTheFolder(
      'The Ferryman',
      'The Ferryman',
      ['beat/Beat 4.md'],
      [
        {
          name: 'Beat 6',
          children: 2,
          childLabel: 'Scene',
          childPlural: 'Scenes',
          lostLabel: 'Beat',
        },
      ],
    );
    await expect
      .element(theOpenedFromTheFolder().notice)
      .toHaveTextContent(
        'Couldn’t open 1 file in The Ferryman’s folder: beat/Beat 4.md. It’s left as it is. Beat 6 holds 2 scenes whose beat’s file wasn’t in the folder. Dismiss',
      );

    await writer.dismissesTheNotification();

    await expect.element(theOpenedFromTheFolder().notice).toBeEmptyDOMElement();
  });
});
