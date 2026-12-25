import { nodesIn, type AriaNode } from '../../../test-helpers/drivers/aria-tree';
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

const unquoted = (text: string): string =>
  text.length > 1 && text.startsWith('"') && text.endsWith('"') ? String(JSON.parse(text)) : text;

const theTextOf = (node: AriaNode): string | undefined => {
  const [said] = nodesIn(node.children).filter(
    ({ role, text }) =>
      (role === 'text' || role === 'paragraph') && text !== undefined && text !== '',
  );
  if (said?.text !== undefined) return unquoted(said.text);
  return node.text === undefined || node.text === '' ? undefined : node.text;
};

export const projectsFolderSeesOn = (driver: Driver): ProjectsFolderSees => ({
  tree: (markFocus = false) => driver.tree(markFocus),
  says: async (text) => {
    const live = nodesIn(await driver.tree()).filter(
      (node) => node.role === 'alert' || node.role === 'status',
    );
    const matching = live.find((node) => theTextOf(node) === text);
    if (matching === undefined) {
      const said = live
        .map((node) => theTextOf(node))
        .filter((held) => held !== undefined)
        .map((held) => JSON.stringify(held))
        .join(' and ');
      throw new Error(`the app says ${said || 'nothing'}, not ${JSON.stringify(text)}`);
    }
    return reporting({ role: matching.role === 'alert' ? 'alert' : 'status' });
  },
});
