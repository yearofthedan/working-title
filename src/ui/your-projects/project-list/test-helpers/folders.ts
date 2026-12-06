import { untitledProjectTitle } from '../../../../domain/project';
import type { ProjectsFolder } from '../../../../ports/projects-folder';
import { theProjectsFolderName } from '../../../test-helpers/folders';

export const aProjectsFolder = (over: Partial<ProjectsFolder> = {}): ProjectsFolder => ({
  name: theProjectsFolderName,
  ownTitle: () => Promise.resolve(undefined),
  freeNameFor: (title) => Promise.resolve(title === '' ? untitledProjectTitle : title),
  start: (title) => Promise.resolve(title === '' ? untitledProjectTitle : title),
  ...over,
});
