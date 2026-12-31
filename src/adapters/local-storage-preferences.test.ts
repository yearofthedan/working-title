import { describe, expect, it } from 'vite-plus/test';
import { localStoragePreferences } from './local-storage-preferences';

const holding = (text: string) => () => ({
  getItem: () => text,
  setItem: () => undefined,
});

const refuses = (): never => {
  throw new Error('this browser keeps no storage');
};

describe('preferences the browser cannot read or keep', () => {
  it.each([
    { kept: 'text that is not JSON', text: '{"helpShown":' },
    { kept: 'null', text: 'null' },
    { kept: 'a value that is not an object', text: '7' },
    { kept: 'only one of the two', text: '{"helpShown":false}' },
    { kept: 'helpShown as text', text: '{"helpShown":"no","actionsFolded":true}' },
    { kept: 'actionsFolded as a number', text: '{"helpShown":false,"actionsFolded":1}' },
  ])('show help and leave the actions open where the browser holds $kept', ({ text }) => {
    expect(localStoragePreferences(holding(text)).read()).toEqual({
      helpShown: true,
      actionsFolded: false,
    });
  });

  it('show help and leave the actions open where the browser refuses its storage', () => {
    expect(localStoragePreferences(refuses).read()).toEqual({
      helpShown: true,
      actionsFolded: false,
    });
  });

  it('do not throw when the browser refuses to write', () => {
    const full = localStoragePreferences(() => ({ getItem: () => null, setItem: refuses }));

    expect(() => full.save({ helpShown: false, actionsFolded: true })).not.toThrow();
  });
});
