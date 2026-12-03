import { describe, expect, it } from 'vite-plus/test';
import type { ImportEdge } from '@yearofthedan/warp';
import { contract, dslOnTheDriver } from './dsl-on-the-driver';

const importOf = (from: string, to: string): ImportEdge => ({
  from,
  to,
  specifier: to,
  names: ['Driver'],
  typeOnly: true,
  line: 1,
});

describe('dsl-on-the-driver', () => {
  it('reports a language file that imports nothing from the driver contract', () => {
    const path = 'src/ui/card/card.dsl.ts';
    expect(dslOnTheDriver({ path, imports: [] })).toEqual([
      expect.objectContaining({
        rule: 'dsl-on-the-driver',
        key: `dsl-on-the-driver:${path}`,
        file: path,
        line: 1,
      }),
    ]);
  });

  it('passes a language file that imports the contract', () => {
    const path = 'e2e/journey.dsl.ts';
    expect(dslOnTheDriver({ path, imports: [importOf(path, contract)] })).toEqual([]);
  });

  it('reports a language file that imports only a protocol driver', () => {
    const path = 'e2e/journey.dsl.ts';
    const imports = [importOf(path, 'src/test-helpers/drivers/playwright.driver.ts')];
    expect(dslOnTheDriver({ path, imports })).toHaveLength(1);
  });

  it('leaves files other than language files alone', () => {
    expect(dslOnTheDriver({ path: 'src/ui/card/card.test.ts', imports: [] })).toEqual([]);
  });
});
