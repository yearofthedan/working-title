import { type Page } from '@playwright/test';
import { settled } from '../../../../test-helpers/drivers/driver';
import type { AppReads } from '../graph.dsl';
import { drawn } from './drawn';

export const playwrightReads = (page: Page): AppReads => ({
  drawn: async () => {
    await page.getByRole('main').getByRole('group').first().waitFor();
    await page.evaluate(settled);
    return page.evaluate(drawn, undefined);
  },
  path: async () =>
    (await page.getByRole('navigation', { name: 'Where you are' }).textContent()) ?? '',
});
