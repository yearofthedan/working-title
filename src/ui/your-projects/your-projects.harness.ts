import {
  folderChooser,
  type FolderChooser,
  type StartedProject,
} from '../../application/projects-folder';
import { aChooserGivingTheFolder } from '../../test-helpers/folders/folders';
import { root } from '../test-helpers/staging';
import { renderYourProjects } from './your-projects.dom';
import { theProjectsFolderName } from '../test-helpers/folders';

export interface Staged {
  readonly chooser?: FolderChooser;
  readonly showingYourProjects?: (draw: () => void) => Promise<void>;
  readonly start?: (title: string, started: StartedProject) => Promise<void>;
}

const theAppShowsTheScreenRightAway = (draw: () => void): Promise<void> => {
  draw();
  return Promise.resolve();
};

export const mountYourProjects = (staged: Staged = {}): void => {
  const mounted = renderYourProjects({
    chooser: staged.chooser ?? folderChooser(aChooserGivingTheFolder(theProjectsFolderName)),
    showingYourProjects: staged.showingYourProjects ?? theAppShowsTheScreenRightAway,
    start: staged.start ?? (() => Promise.resolve()),
  });
  const main = root('main');
  main.before(mounted.heading);
  main.append(mounted.element);
};
