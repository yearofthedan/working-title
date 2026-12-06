import * as browser from 'vite-plus/test/browser';
import { settled } from '../../../../test-helpers/drivers/driver';
import type { AppReads, Reads } from '../graph.dsl';
import { drawn } from './drawn';

export const readsIn = (root: () => ParentNode): Reads => ({
  drawn: async () => {
    await settled();
    return drawn(root());
  },
});

export const appReadsIn = (root: () => ParentNode): AppReads => ({
  ...readsIn(root),
  path: async () =>
    browser.page.getByRole('navigation', { name: 'Where you are' }).element().textContent ?? '',
});

export const appReadsOnThePage = (): AppReads => appReadsIn(() => document);
