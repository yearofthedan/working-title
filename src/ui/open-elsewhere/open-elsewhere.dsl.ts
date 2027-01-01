import type { Driver } from '../../test-helpers/drivers/driver';

export interface OpenElsewhereWriter {
  usesItHere(): Promise<void>;
}

export const openElsewhereWriterOn = (driver: Driver): OpenElsewhereWriter => ({
  usesItHere: () => driver.click('button', 'Use it here'),
});
