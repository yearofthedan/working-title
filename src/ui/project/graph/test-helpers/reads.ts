import * as browser from 'vite-plus/test/browser';
import { settled } from '../../../../test-helpers/drivers/driver';
import type { WhereYouAre } from '../../project.dsl';
import type { DrawnCards } from '../graph.dsl';
import { drawn } from './drawn';

export const cardsIn = (root: () => ParentNode): DrawnCards => ({
  drawn: async () => {
    await settled();
    return drawn(root());
  },
});

export const whereYouAreOnThePage = (): WhereYouAre => ({
  path: async () =>
    browser.page.getByRole('navigation', { name: 'Where you are' }).element().textContent ?? '',
});
