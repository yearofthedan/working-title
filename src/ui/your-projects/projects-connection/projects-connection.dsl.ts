import type { Driver } from '../../../test-helpers/drivers/driver';

export interface ProjectsConnectionWriter {
  reconnectsTheProjectsFolder(): Promise<void>;
}

export const projectsConnectionWriterOn = (driver: Driver): ProjectsConnectionWriter => ({
  reconnectsTheProjectsFolder: () =>
    driver.click('button', 'Reconnect…', { role: 'status', name: 'Your projects folder' }),
});
