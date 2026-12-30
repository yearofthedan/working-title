import type { Driver } from '../../test-helpers/drivers/driver';

export interface FooterWriter {
  hidesHelp(): Promise<void>;
  showsHelp(): Promise<void>;
  foldsTheFooter(): Promise<void>;
  opensTheFooter(): Promise<void>;
  putsTheFocusOnHideHelp(): Promise<void>;
}

export const footerWriterOn = (driver: Driver): FooterWriter => ({
  hidesHelp: () => driver.click('button', 'Hide help'),
  showsHelp: () => driver.click('button', 'Show help'),
  foldsTheFooter: () => driver.click('button', 'Actions'),
  opensTheFooter: () => driver.click('button', 'Actions'),
  putsTheFocusOnHideHelp: () => driver.focus('button', 'Hide help'),
});
