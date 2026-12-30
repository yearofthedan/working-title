import { describe, expect, it, vi } from 'vite-plus/test';
import { vitestBrowserDriver } from '../test-helpers/vitest-browser.driver';
import { missingFolderWriterOn } from './missing-folder.dsl';
import { mountTheMissingFolder } from './missing-folder.harness';
import { theMissingFolder } from './missing-folder.page-object';

const writer = missingFolderWriterOn(vitestBrowserDriver());

describe('the notice that the project’s folder is missing', () => {
  it('says where to put the folder back, and tries again on Retry', async () => {
    const retry = vi.fn();
    mountTheMissingFolder({ projectsFolder: 'Writing', folder: 'The Ferryman', retry });

    await expect
      .element(theMissingFolder().notice)
      .toHaveTextContent(
        'Couldn’t find this project’s folder. Put it back in Writing as “The Ferryman”. Retry',
      );

    await writer.retriesTheFolder();

    expect(retry).toHaveBeenCalledOnce();
  });
});
