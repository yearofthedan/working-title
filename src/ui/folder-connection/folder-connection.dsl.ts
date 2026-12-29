import type { Driver } from '../../test-helpers/drivers/driver';

export interface FolderConnectionWriter {
  clicksReconnect(): Promise<void>;
  retriesTheFolder(): Promise<void>;
}

export const folderConnectionWriterOn = (driver: Driver): FolderConnectionWriter => ({
  clicksReconnect: () => driver.click('button', 'Reconnect…'),
  retriesTheFolder: () => driver.click('button', 'Retry'),
});
