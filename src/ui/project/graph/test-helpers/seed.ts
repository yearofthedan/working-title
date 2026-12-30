import { openProject, type OpenProject } from '../../../../application/project/project';
import { newProject } from '../../../../domain/project';
import { snowflakeExtended } from '../../../../methods/snowflake-extended';
import type { ProjectStore } from '../../../../ports/project-store';
import { inMemory, type SeededProject } from '../../../../test-helpers/seed/seed';

export const anInMemoryProject = async (
  seed?: SeededProject,
): Promise<{ store: ProjectStore; project: OpenProject }> => {
  const store = inMemory();
  const project = seed ?? newProject(snowflakeExtended, () => crypto.randomUUID());
  await store.save(project);
  return { store, project: await openProject(snowflakeExtended, store, project) };
};
