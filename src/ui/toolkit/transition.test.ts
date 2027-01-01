import { describe, expect, it } from 'vite-plus/test';
import { timingOf, whileMeasuring } from './transition';

describe('the transition a card is measured under', () => {
  it('leaves out the width and the height, and keeps visibility only when asked', () => {
    const drawn = 'left, top, width, height, opacity, visibility';

    expect(whileMeasuring(drawn, true)).toBe('left, top, opacity, visibility');
    expect(whileMeasuring(drawn, false)).toBe('left, top, opacity');
  });

  it('gives back all, the computed value under reduced motion', () => {
    expect(whileMeasuring('all', false)).toBe('all');
  });
});

describe('the timing an animation takes from a style', () => {
  it('reads the duration in milliseconds, and the easing as it stands', () => {
    expect(
      timingOf({
        transitionDuration: '0.25s',
        transitionTimingFunction: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
      }),
    ).toEqual({ duration: 250, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
  });
});
