import { openProject, type OpenProject } from '../../../application/project/project';
import { snowflakeExtended } from '../../../methods/snowflake-extended';
import type { Project } from '../../../domain/project';
import type { ProjectStore } from '../../../ports/project-store';
import { inMemory, type SeededProject } from '../../../test-helpers/seed/seed';
import type { Timer } from '../../../application/utils/timer';
import type { ProjectFolder } from '../../../application/projects-folder/projects-folder';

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

const theKept = async (store: ProjectStore, project: SeededProject): Promise<Project> => {
  const kept = await store.load();
  if (kept !== undefined) return kept;
  await store.save(project);
  return project;
};

export const seededWith = (project: SeededProject, store: ProjectStore = inMemory()): Seeded => ({
  store,
  open: async () => {
    return openProject(snowflakeExtended, store, await theKept(store, project));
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
    const kept = await theKept(store, project);
    return openProject(snowflakeExtended, store, kept, undefined, folder, timer);
  },
});
