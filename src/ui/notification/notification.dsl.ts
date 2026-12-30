import type { Driver } from '../../test-helpers/drivers/driver';

export interface NotificationWriter {
  clicksReload(): Promise<void>;
  dismissesTheNotification(): Promise<void>;
}

export const notificationWriterOn = (driver: Driver): NotificationWriter => ({
  clicksReload: () => driver.click('button', 'Reload'),
  dismissesTheNotification: () => driver.click('button', 'Dismiss'),
});
