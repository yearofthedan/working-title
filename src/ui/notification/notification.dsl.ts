import type { Driver } from '../../test-helpers/drivers/driver';

export interface NotificationWriter {
  clicksReload(): Promise<void>;
}

export const notificationWriterOn = (driver: Driver): NotificationWriter => ({
  clicksReload: () => driver.click('button', 'Reload'),
});
