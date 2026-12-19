import type { DirectoryPicker } from '../../adapters/file-system-folders';
import { startApp, type StartedApp, type StartUp } from '../../app';
import type { ProjectStore } from '../../ports/project-store';
import type { NewVersion } from '../../ui/notification/notification.dom';
import { inMemory } from '../seed/seed';
import { aDrivenTimer } from './driven-timer';

const apps = new Map<ParentNode, StartedApp>();

let store: ProjectStore = inMemory();
let clock = aDrivenTimer();

export interface Staging {
  readonly store?: ProjectStore;
  readonly newVersion?: NewVersion;
  readonly timer?: StartUp['timer'];
}

export const stopTheApp = (): void => {
  for (const app of apps.values()) app.stop();
  apps.clear();
};

export const settleTheWriting = async (page: ParentNode = document): Promise<void> => {
  for (;;) {
    await apps.get(page)?.settled();
    if (!clock.fire()) return;
  }
};

export const openTheApp = async (
  page: ParentNode = document,
  on: Staging = {},
  picker?: DirectoryPicker,
): Promise<void> => {
  apps.get(page)?.stop();
  clock = aDrivenTimer();
  if (on.store !== undefined) store = on.store;
  apps.set(
    page,
    await startApp(page, {
      store,
      newVersion: on.newVersion,
      picker,
      timer: on.timer ?? clock.timer,
    }),
  );
};

export const reopenTheApp = async (picker: DirectoryPicker, on: Staging = {}): Promise<void> => {
  stopTheApp();

  const main = document.querySelector<HTMLElement>('main');
  const width = main?.style.width ?? '';
  const label = main?.getAttribute('aria-label');

  const freshMain = document.createElement('main');
  freshMain.style.width = width;
  if (label !== null && label !== undefined) freshMain.setAttribute('aria-label', label);

  main?.replaceWith(freshMain);

  await openTheApp(document, on, picker);
};
