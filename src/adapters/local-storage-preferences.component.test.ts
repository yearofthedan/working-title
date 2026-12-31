import { afterEach, describe, expect, it } from 'vite-plus/test';
import { localStoragePreferences } from './local-storage-preferences';

describe('the preferences the browser keeps', () => {
  afterEach(() => localStorage.clear());

  it('shows help and leaves the actions open for a writer who has chosen nothing', () => {
    expect(localStoragePreferences().read()).toEqual({ helpShown: true, actionsFolded: false });
  });

  it('are what was saved, read back by a fresh page', () => {
    localStoragePreferences().save({ helpShown: false, actionsFolded: true });

    expect(localStoragePreferences().read()).toEqual({ helpShown: false, actionsFolded: true });
  });

  it('keep one choice as it was when the other is saved', () => {
    localStoragePreferences().save({ helpShown: false });
    localStoragePreferences().save({ actionsFolded: true });

    expect(localStoragePreferences().read()).toEqual({ helpShown: false, actionsFolded: true });
  });
});
