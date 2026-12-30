import type { Driver } from '../../test-helpers/drivers/driver';

export interface ChangedFilesWriter {
  compares(): Promise<void>;
}

export const changedFilesWriterOn = (driver: Driver): ChangedFilesWriter => ({
  compares: () => driver.click('button', 'Compare'),
});
