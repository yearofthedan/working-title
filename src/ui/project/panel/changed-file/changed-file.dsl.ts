import type { Driver } from '../../../../test-helpers/drivers/driver';

export interface ChangedFileWriter {
  putsTheFocusOnTheFileText(): Promise<void>;
  choosesToKeepMine(): Promise<void>;
  choosesToUseTheFile(): Promise<void>;
}

export const changedFileWriterOn = (driver: Driver): ChangedFileWriter => ({
  putsTheFocusOnTheFileText: () => driver.focus('group', 'In your folder'),
  choosesToKeepMine: () => driver.click('button', 'Keep mine'),
  choosesToUseTheFile: () => driver.click('button', 'Use the file’s'),
});
