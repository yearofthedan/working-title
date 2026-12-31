import { nodesIn } from '../../../../test-helpers/drivers/aria-tree';
import type { Driver, Within } from '../../../../test-helpers/drivers/driver';

export interface FacetLabelWriter {
  putsTheFocusIn(label: string): Promise<void>;
}

export interface FacetLabelSees {
  whatTheFacetAsks(): Promise<string>;
}

export const facetLabelWriterOn = (driver: Driver, within?: Within): FacetLabelWriter => ({
  putsTheFocusIn: (label) => driver.focus('textbox', label, within),
});

export const facetLabelSeesOn = (driver: Driver, within?: Within): FacetLabelSees => ({
  whatTheFacetAsks: async () => {
    const nodes = nodesIn(await driver.tree());
    const inside =
      within === undefined
        ? nodes
        : nodesIn(
            nodes.find(({ role, name }) => role === within.role && name === within.name)
              ?.children ?? [],
          );
    return inside.find(({ role }) => role === 'paragraph')?.text ?? '';
  },
});
