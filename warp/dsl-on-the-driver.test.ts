import { describe, expect, it } from 'vite-plus/test';
import type { ImportEdge } from '@yearofthedan/warp';
import { dslOnTheDriver, theDriverInterface } from './dsl-on-the-driver';

const importOf = (from: string, to: string): ImportEdge => ({
  from,
  to,
  specifier: to,
  names: ['Driver'],
  typeOnly: true,
  line: 1,
});

describe('dsl-on-the-driver', () => {
  it('reports a DSL file that imports nothing from the driver interface', () => {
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

  it('passes a DSL file that imports the driver interface', () => {
    const path = 'e2e/journey.dsl.ts';
    expect(dslOnTheDriver({ path, imports: [importOf(path, theDriverInterface)] })).toEqual([]);
  });

  it('reports a DSL file that imports only a protocol driver', () => {
    const path = 'e2e/journey.dsl.ts';
    const imports = [importOf(path, 'src/test-helpers/drivers/playwright.driver.ts')];
    expect(dslOnTheDriver({ path, imports })).toHaveLength(1);
  });

  it('leaves files other than DSL files alone', () => {
    expect(dslOnTheDriver({ path: 'src/ui/card/card.test.ts', imports: [] })).toEqual([]);
  });
});
