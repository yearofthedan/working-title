import type {
  ListedProject,
  ProjectsFolder,
  StartedProject,
} from '../../../application/projects-folder/projects-folder';
import { aProjectsFolder } from './test-helpers/folders';
import { root } from '../../test-helpers/staging';
import { renderProjectList } from './project-list.dom';

export interface Staged {
  readonly folder?: ProjectsFolder;
  readonly start?: (title: string, started: StartedProject) => Promise<void>;
  readonly open?: (project: ListedProject) => Promise<boolean>;
}

export const mountProjectList = (staged: Staged = {}): void => {
  const folder = staged.folder ?? aProjectsFolder();
  const mounted = renderProjectList({
    folder,
    starting: { folder, start: staged.start ?? (() => Promise.resolve()) },
    open: staged.open ?? (() => Promise.resolve(true)),
  });
  root('main').append(mounted.element);
};
