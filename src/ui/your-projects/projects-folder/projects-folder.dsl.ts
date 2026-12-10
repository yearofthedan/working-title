import { printing, type AriaNode } from '../../../test-helpers/drivers/aria-tree';
import type { Driver } from '../../../test-helpers/drivers/driver';
import { reporting, type Evidence } from '../../../test-helpers/runner/steps';

export interface ProjectsFolderWriter {
  choosesAFolder(): Promise<void>;
}

export interface ProjectsFolderSees {
  tree(markFocus?: boolean): Promise<readonly AriaNode[]>;
  says(text: string): Promise<Evidence>;
}

export const projectsFolderWriterOn = (driver: Driver): ProjectsFolderWriter => ({
  choosesAFolder: () => driver.click('button', 'Choose a folder…'),
});

export const projectsFolderSeesOn = (driver: Driver): ProjectsFolderSees => ({
  tree: (markFocus = false) => driver.tree(markFocus),
  says: async (text) => {
    const said = printing(await driver.tree())
      .map((line) => /^\s*- alert: (.*)$/.exec(line)?.[1])
      .find((line) => line !== undefined);
    if (said !== text) {
      throw new Error(
        `the app says ${JSON.stringify(said ?? 'nothing')}, not ${JSON.stringify(text)}`,
      );
    }
    return reporting({ role: 'alert' });
  },
});
