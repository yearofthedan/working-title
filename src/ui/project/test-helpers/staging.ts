import * as browser from 'vite-plus/test/browser';
import { laidOut } from '../../../test-helpers/staging/graph-page';

export const narrowThePane = (width: number): void => {
  document.querySelector('main')!.style.width = `${width}px`;
};

export const theViewport = async (width: number, height: number): Promise<void> => {
  await browser.page.viewport(width, height);
};

export const aPageWithoutAMain = (): Document => {
  document.body.replaceChildren();
  return document;
};

export const moving = (): readonly Animation[] => {
  document.body.offsetWidth;
  return document.getAnimations();
};

export const fading = (): readonly Animation[] =>
  moving().filter(
    (animation) =>
      animation.playState === 'running' &&
      animation.effect instanceof KeyframeEffect &&
      animation.effect.pseudoElement !== null,
  );

export const partWay = async (): Promise<void> => {
  for (let frame = 0; frame < 12; frame += 1) {
    await laidOut();
    if (moving().some((animation) => Number(animation.currentTime ?? 0) > 100)) return;
  }
};

export const holdMoves = (): void => {
  for (const move of moving()) move.pause();
};

export const holdNewMovesAtTheirStart = (): number => {
  const started = moving().filter(({ playState }) => playState === 'running');
  for (const move of started) {
    move.pause();
    move.currentTime = 0;
  }
  return started.length;
};

export const bringMovesToTheirLastMoment = (): void => {
  for (const move of moving()) {
    move.currentTime = Number(move.effect?.getComputedTiming().endTime ?? 0) - 1;
  }
};

export const finishMoves = (): void => {
  for (const move of moving()) move.finish();
};
