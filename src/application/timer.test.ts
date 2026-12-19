import { describe, expect, it } from 'vite-plus/test';
import { realTimer } from './timer';

describe('the real timer', () => {
  it('runs the callback it is given after the wait, and drops one whose cancel was called', async () => {
    const ran: string[] = [];
    realTimer.after(1, () => ran.push('kept'));
    const cancel = realTimer.after(1, () => ran.push('cancelled'));
    cancel();

    const waited = Promise.withResolvers<void>();
    realTimer.after(20, () => waited.resolve());

    await waited.promise;

    expect(ran).toEqual(['kept']);
  });

  it('reads the platform’s clock', () => {
    const before = performance.now();

    expect(realTimer.now()).toBeGreaterThanOrEqual(before);
  });
});
