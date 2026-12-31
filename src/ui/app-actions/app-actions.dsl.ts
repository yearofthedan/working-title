import type { Driver } from '../../test-helpers/drivers/driver';

export interface AppActionsWriter {
  hidesHelp(): Promise<void>;
  showsHelp(): Promise<void>;
  foldsTheActions(): Promise<void>;
  opensTheActions(): Promise<void>;
  putsTheFocusOnHideHelp(): Promise<void>;
}

export const appActionsWriterOn = (driver: Driver): AppActionsWriter => ({
  hidesHelp: () => driver.click('button', 'Hide help'),
  showsHelp: () => driver.click('button', 'Show help'),
  foldsTheActions: () => driver.click('button', 'Actions'),
  opensTheActions: () => driver.click('button', 'Actions'),
  putsTheFocusOnHideHelp: () => driver.focus('button', 'Hide help'),
});
