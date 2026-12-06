import { type Page } from '@playwright/test';
import { settled } from '../../../../test-helpers/drivers/driver';
import type { WhereYouAre } from '../../project.dsl';
import type { DrawnCards } from '../graph.dsl';
import { drawn } from './drawn';

export const playwrightCards = (page: Page): DrawnCards => ({
  drawn: async () => {
    await page.getByRole('main').getByRole('group').first().waitFor();
    await page.evaluate(settled);
    return page.evaluate(drawn, undefined);
  },
});

export const playwrightWhereYouAre = (page: Page): WhereYouAre => ({
  path: async () =>
    (await page.getByRole('navigation', { name: 'Where you are' }).textContent()) ?? '',
});
