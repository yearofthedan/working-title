import type { ProjectFolder, ProjectsFolder } from '../../../application/projects-folder';
import { aProjectsFolder } from './test-helpers/folders';
import { root } from '../../test-helpers/staging';
import { renderProjectList } from './project-list.dom';

export interface Staged {
  readonly folder?: ProjectsFolder;
  readonly start?: (title: string, folder: ProjectFolder) => Promise<void>;
}

export const mountProjectList = (staged: Staged = {}): void => {
  const mounted = renderProjectList({
    folder: staged.folder ?? aProjectsFolder(),
    start: staged.start ?? (() => Promise.resolve()),
  });
  root('main').append(mounted.element);
};
