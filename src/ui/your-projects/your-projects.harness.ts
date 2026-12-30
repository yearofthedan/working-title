import {
  folderChooser,
  type FolderChooser,
  type KeptProjectsFolder,
  type ListedProject,
  type ProjectsFolder,
  type StartedProject,
} from '../../application/projects-folder/projects-folder';
import { aChooserGivingTheFolder } from '../../test-helpers/folders/folders';
import { root } from '../test-helpers/staging';
import { renderYourProjects } from './your-projects.dom';
import { theProjectsFolderName } from '../test-helpers/folders';

export interface Staged {
  readonly kept?: KeptProjectsFolder;
  readonly chooser?: FolderChooser;
  readonly showingYourProjects?: (draw: () => void) => Promise<void>;
  readonly start?: (title: string, started: StartedProject) => Promise<void>;
  readonly open?: (folder: ProjectsFolder | undefined, project: ListedProject) => Promise<boolean>;
}

const theAppShowsTheScreenRightAway = (draw: () => void): Promise<void> => {
  draw();
  return Promise.resolve();
};

export const mountYourProjects = (staged: Staged = {}): void => {
  const mounted = renderYourProjects({
    kept: staged.kept ?? { kind: 'missing' },
    chooser: staged.chooser ?? folderChooser(aChooserGivingTheFolder(theProjectsFolderName)),
    showingYourProjects: staged.showingYourProjects ?? theAppShowsTheScreenRightAway,
    start: staged.start ?? (() => Promise.resolve()),
    open: staged.open ?? (() => Promise.resolve(true)),
  });
  const main = root('main');
  main.before(mounted.heading);
  main.append(mounted.element);
};
