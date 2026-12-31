import type { Preferences } from '../ports/preferences';

type Choices = ReturnType<Preferences['read']>;

const key = 'working-title:preferences';

const untilTheWriterChooses: Choices = { helpShown: true, actionsFolded: false };

const isChoices = (value: unknown): value is Choices =>
  typeof value === 'object' &&
  value !== null &&
  'helpShown' in value &&
  typeof value.helpShown === 'boolean' &&
  'actionsFolded' in value &&
  typeof value.actionsFolded === 'boolean';

export const localStoragePreferences = (
  storage: () => Pick<Storage, 'getItem' | 'setItem'> = () => localStorage,
): Preferences => {
  const read = (): Choices => {
    try {
      const kept: unknown = JSON.parse(storage().getItem(key) ?? 'null');
      return isChoices(kept) ? kept : untilTheWriterChooses;
    } catch {
      return untilTheWriterChooses;
    }
  };
  return {
    read,
    save: (changed) => {
      try {
        storage().setItem(key, JSON.stringify({ ...read(), ...changed }));
      } catch {
        return;
      }
    },
  };
};
