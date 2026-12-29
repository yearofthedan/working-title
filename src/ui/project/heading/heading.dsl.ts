import type { Driver } from '../../../test-helpers/drivers/driver';

export interface HeadingWriter {
  compares(): Promise<void>;
  clicksThePathTo(piece: string): Promise<void>;
  goesBackToYourProjects(): Promise<void>;
}

export const headingWriterOn = (driver: Driver): HeadingWriter => ({
  compares: () => driver.click('button', 'Compare'),
  clicksThePathTo: (piece) =>
    driver.click('button', piece, { role: 'navigation', name: 'Where you are' }),
  goesBackToYourProjects: () => driver.click('button', 'Your projects'),
});
