import { untitledProjectTitle } from '../../../../domain/folder-name';
import type {
  ProjectFolder,
  ProjectsFolder,
} from '../../../../application/projects-folder/projects-folder';
import { theProjectsFolderName } from '../../../test-helpers/folders';

export const aProjectFolder: ProjectFolder = {
  write: async () => '',
  read: async () => undefined,
  keepCopy: async () => '',
};

export const aProjectsFolder = (over: Partial<ProjectsFolder> = {}): ProjectsFolder => ({
  name: theProjectsFolderName,
  projects: [],
  nameFor: (title) => Promise.resolve(title === '' ? untitledProjectTitle : title),
  start: (title) =>
    Promise.resolve({ name: title === '' ? untitledProjectTitle : title, folder: aProjectFolder }),
  folderFor: () => Promise.resolve(undefined),
  open: () => Promise.resolve(undefined),
  ...over,
});
