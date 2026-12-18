import type { Driver } from '../src/test-helpers/drivers/driver';
import { reporting, type StepAction } from '../src/test-helpers/runner/steps';

export interface PrivateBuild {
  readonly driver: Driver;
  installsANewVersion(): Promise<void>;
  showsTheNotification(): Promise<void>;
  opensOnTheNewVersion(): Promise<void>;
}

export const newVersionSteps = (build: PrivateBuild): Record<string, StepAction> => ({
  'a new version is installed': () => build.installsANewVersion(),
  'a notification says a new version is ready': async () => {
    await build.showsTheNotification();
    return reporting({ role: 'status' });
  },
});
