import { describe, expect, it } from 'vite-plus/test';
import { clicking, type Finds, type Point } from './driver';

describe('clicking a part', () => {
  const clicksSeenBy = async (at?: Point, times?: number): Promise<unknown[]> => {
    const seen: unknown[] = [];
    const part = {
      click: (options?: unknown): Promise<void> => {
        seen.push(options);
        return Promise.resolve();
      },
    };
    // shortcut: a stand-in for Finds rather than the real one, until the driver test builds a real Finds
    // oxlint-disable-next-line typescript/consistent-type-assertions
    const page = { getByRole: () => ({ ...part, getByRole: () => part }) } as unknown as Finds;
    await clicking(page)('group', 'Beat 2', undefined, at, times);
    return seen;
  };

  it('clicks at the point it is given', async () => {
    expect(await clicksSeenBy({ x: 0, y: 16 })).toEqual([{ position: { x: 0, y: 16 } }]);
  });

  it('clicks as many times in a row as it is given', async () => {
    expect(await clicksSeenBy({ x: 0, y: 16 }, 2)).toEqual([
      { position: { x: 0, y: 16 }, clickCount: 2 },
    ]);
  });

  it('clicks the middle of the part when it is given no point', async () => {
    expect(await clicksSeenBy()).toEqual([undefined]);
  });
});
