import type { Driver } from '../../../test-helpers/drivers/driver';

export interface HeadingWriter {
  clicksThePathTo(piece: string): Promise<void>;
  compares(): Promise<void>;
}

export const headingWriterOn = (driver: Driver): HeadingWriter => ({
  clicksThePathTo: (piece) =>
    driver.click('button', piece, { role: 'navigation', name: 'Where you are' }),
  compares: () => driver.click('button', 'Compare'),
});
