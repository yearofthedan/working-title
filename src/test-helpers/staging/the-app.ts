import type { DirectoryPicker } from '../../adapters/file-system-folders';
import { startApp, type StartUp } from '../../app';
import type { ProjectStore } from '../../ports/project-store';
import type { NewVersion } from '../../ui/notification/notification.dom';
import { inMemory } from '../seed/seed';

const stops = new Map<ParentNode, () => void>();

let store: ProjectStore = inMemory();

export interface Staging {
  readonly store?: ProjectStore;
  readonly newVersion?: NewVersion;
  readonly timer?: StartUp['timer'];
}

export const stopTheApp = (): void => {
  for (const stop of stops.values()) stop();
  stops.clear();
};

export const openTheApp = async (
  page: ParentNode = document,
  on: Staging = {},
  picker?: DirectoryPicker,
): Promise<void> => {
  stops.get(page)?.();
  if (on.store !== undefined) store = on.store;
  stops.set(
    page,
    await startApp(page, { store, newVersion: on.newVersion, picker, timer: on.timer }),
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
