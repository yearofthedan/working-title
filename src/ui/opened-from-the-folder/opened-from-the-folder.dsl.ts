import type { Driver } from '../../test-helpers/drivers/driver';

export interface OpenedFromTheFolderWriter {
  dismissesTheNotification(): Promise<void>;
}

export const openedFromTheFolderWriterOn = (driver: Driver): OpenedFromTheFolderWriter => ({
  dismissesTheNotification: () => driver.click('button', 'Dismiss'),
});
