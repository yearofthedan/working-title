import type { Opening, ReloadingDriver } from '../src/test-helpers/drivers/driver';
import type { SeededProject } from '../src/test-helpers/seed/seed';
import type { StepAction } from '../src/test-helpers/runner/steps';
import {
  startUpSteps,
  startUpWriterOn,
  type StartUpSees,
  type StartUpWriter,
} from '../src/ui/start-up.dsl';

export interface Journey extends StartUpWriter {
  reloads(): Promise<void>;
}

export const journeyOn = (
  driver: ReloadingDriver,
  opening: Opening,
  startFrom?: (project: SeededProject) => Promise<void>,
): Journey => ({
  ...startUpWriterOn(driver, opening, startFrom),
  reloads: () => driver.reload(),
});

export const journeySteps = (journey: Journey, sees: StartUpSees): Record<string, StepAction> => ({
  ...startUpSteps(journey, sees),
  'reloads the app': () => journey.reloads(),
});
