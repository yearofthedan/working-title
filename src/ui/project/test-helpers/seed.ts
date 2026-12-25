import { openProject, type OpenProject } from '../../../application/project';
import { snowflakeExtended } from '../../../methods/snowflake-extended';
import type { Project } from '../../../domain/project';
import type { ProjectStore } from '../../../ports/project-store';
import { inMemory, type SeededProject } from '../../../test-helpers/seed/seed';
import type { Timer } from '../../../application/folder-writer';
import type { ProjectFolder } from '../../../application/projects-folder';

export interface HoldingSaves extends ProjectStore {
  release(): void;
}

export const holdingSaves = (start?: Project): HoldingSaves => {
  let held: Project | undefined = start;
  const waiting: (() => void)[] = [];
  return {
    ...inMemory(),
    load: async () => held,
    save: async (project) => {
      held = project;
      const { promise, resolve } = Promise.withResolvers<void>();
      waiting.push(resolve);
      await promise;
    },
    release: () => {
      for (const resolve of waiting.splice(0)) resolve();
    },
  };
};

export interface Seeded {
  readonly store: ProjectStore;
  readonly open: () => Promise<OpenProject>;
}

export const seededWith = (project: SeededProject, store: ProjectStore = inMemory()): Seeded => ({
  store,
  open: async () => {
    if ((await store.load()) === undefined) await store.save(project);
    return openProject(snowflakeExtended, store);
  },
});

export const seededOverAFolder = (
  project: SeededProject,
  folder: ProjectFolder,
  timer: Timer,
  store: ProjectStore = inMemory(),
): Seeded => ({
  store,
  open: async () => {
    if ((await store.load()) === undefined) await store.save(project);
    return openProject(snowflakeExtended, store, undefined, folder, timer);
  },
});
