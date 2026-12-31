import type { Driver, Within } from '../../../../test-helpers/drivers/driver';

export interface FacetLabelWriter {
  putsTheFocusIn(label: string): Promise<void>;
}

export const facetLabelWriterOn = (driver: Driver, within?: Within): FacetLabelWriter => ({
  putsTheFocusIn: (label) => driver.focus('textbox', label, within),
});
