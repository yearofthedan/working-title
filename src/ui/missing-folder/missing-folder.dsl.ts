import type { Driver } from '../../test-helpers/drivers/driver';

export interface MissingFolderWriter {
  retriesTheFolder(): Promise<void>;
}

export const missingFolderWriterOn = (driver: Driver): MissingFolderWriter => ({
  retriesTheFolder: () => driver.click('button', 'Retry'),
});
