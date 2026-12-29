import { aFakeTimer, type FakeTimer } from '../../test-helpers/folders/fake-timer';
import { awaitTheWritesInFlight, type Staging } from '../../test-helpers/staging/the-app';

let clock: FakeTimer = aFakeTimer();

export const onADrivenClock = (on: Staging): Staging => {
  clock = aFakeTimer();
  return { ...on, timer: clock };
};

export const settleTheWriting = async (): Promise<void> => {
  for (;;) {
    await awaitTheWritesInFlight();
    if (!clock.fire()) return;
  }
};

export const pauseTheWriter = async (): Promise<void> => {
  await awaitTheWritesInFlight();
  clock.fire();
  await awaitTheWritesInFlight();
};
