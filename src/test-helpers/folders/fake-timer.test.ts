import { describe, expect, it } from 'vite-plus/test';
import { aFakeTimer } from './fake-timer';

describe('a clock a test drives', () => {
  it('runs what is due when it is advanced, in time order, reading the clock as it moves', () => {
    const clock = aFakeTimer();
    const ran: string[] = [];
    clock.after(20, () => ran.push(`twenty at ${clock.now()}`));
    clock.after(10, () => ran.push(`ten at ${clock.now()}`));

    clock.advance(15);

    expect(ran).toEqual(['ten at 10']);
    expect(clock.now()).toBe(15);

    clock.advance(5);

    expect(ran).toEqual(['ten at 10', 'twenty at 20']);
  });

  it('runs the earliest it holds whatever its time, so a screen’s clock can be driven', () => {
    const clock = aFakeTimer();
    const ran: string[] = [];
    clock.after(10_000, () => ran.push(`ten seconds at ${clock.now()}`));

    expect(clock.fire()).toBe(true);
    expect(ran).toEqual(['ten seconds at 10000']);

    expect(clock.fire()).toBe(false);
    expect(ran).toHaveLength(1);
  });

  it('never runs what its cancel dropped', () => {
    const clock = aFakeTimer();
    const ran: string[] = [];
    const cancel = clock.after(5, () => ran.push('cancelled'));
    clock.after(5, () => ran.push('kept'));
    cancel();

    clock.advance(5);

    expect(ran).toEqual(['kept']);
  });
});
