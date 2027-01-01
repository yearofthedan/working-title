import { describe, expect, it, vi } from 'vite-plus/test';
import { vitestBrowserDriver } from '../test-helpers/vitest-browser.driver';
import { openElsewhereWriterOn } from './open-elsewhere.dsl';
import { mountTheOpenElsewhere } from './open-elsewhere.harness';
import { theOpenElsewhere } from './open-elsewhere.page-object';

const writer = openElsewhereWriterOn(vitestBrowserDriver());

describe('the notice that the project is open in another window', () => {
  it('names the project, and describes its button with the words beside it', async () => {
    const useItHere = vi.fn();
    mountTheOpenElsewhere({ title: 'The Ferryman', useItHere });

    await expect
      .element(theOpenElsewhere().notice)
      .toHaveTextContent('The Ferryman is open in another window. Use it here');
    await expect
      .element(theOpenElsewhere().useItHere)
      .toHaveAccessibleDescription('The Ferryman is open in another window.');

    await writer.usesItHere();

    expect(useItHere).toHaveBeenCalledOnce();
  });
});
