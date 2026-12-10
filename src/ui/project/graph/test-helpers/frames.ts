import type { Page } from '@playwright/test';
import { stepInto, type Frame } from '../../test-helpers/frames';

export const movedBy = (before: Frame, now: Frame, what: string): number => {
  const was = before.boxes.get(what);
  const is = now.boxes.get(what);
  if (was === undefined || is === undefined) return 0;
  return Math.max(Math.abs(is.left - was.left), Math.abs(is.top - was.top));
};

export const arrivalStep = (frames: readonly Frame[]): number => {
  let last = 1;
  for (let at = 1; at < frames.length; at += 1) {
    if (stepInto(frames[at - 1]!, frames[at]!) > 0.5) last = at;
  }
  return stepInto(frames[last - 1]!, frames[last]!);
};

export const opensWatchingTheGraph = async (page: Page): Promise<readonly string[]> => {
  await page.addInitScript(() => {
    const frames: string[] = [];
    const sample = (): void => {
      const cards = [...document.querySelectorAll<HTMLElement>('main fieldset')];
      if (cards.length > 0) {
        frames.push(
          cards
            .map((card) => {
              const box = card.getBoundingClientRect();
              return `${card.querySelector('h2, h3, h4')?.textContent ?? ''} ${box.left} ${box.top} ${box.width} ${box.height}`;
            })
            .join(' | '),
        );
        document.documentElement.dataset.graphFrames = frames.join('\n');
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.reload();
  return page.evaluate(async () => {
    await document.fonts.ready;
    const { promise, resolve } = Promise.withResolvers<void>();
    requestAnimationFrame(() =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
    await promise;
    return (document.documentElement.dataset.graphFrames ?? '')
      .split('\n')
      .filter((frame) => frame !== '');
  });
};
