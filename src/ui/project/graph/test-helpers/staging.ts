import { type Frame } from '../../test-helpers/frames';
import { nameOf } from '../card/card.page-object';
import { everyCard } from '../graph.page-object';
import { moving } from '../../../test-helpers/staging';

export interface StartedTransition {
  readonly property: string;
  readonly easing: string;
}

export const startedTransitions = (): readonly StartedTransition[] =>
  document
    .getAnimations()
    .filter((animation) => animation instanceof CSSTransition)
    .map((animation) => ({
      property: animation.transitionProperty,
      easing: animation.effect?.getComputedTiming().easing ?? '',
    }));

export const frameNow = (): Frame => ({
  at: performance.now(),
  running: moving().length,
  boxes: new Map(everyCard().map((card) => [nameOf(card), card.getBoundingClientRect()])),
});

export const recorded = async (play: () => Promise<void>): Promise<readonly Frame[]> => {
  const frames: Frame[] = [];
  const { promise, resolve } = Promise.withResolvers<void>();
  let sampling = true;
  const tick = (): void => {
    frames.push(frameNow());
    if (sampling) requestAnimationFrame(tick);
    else resolve();
  };
  requestAnimationFrame(tick);
  await play();
  sampling = false;
  await promise;
  return frames;
};
