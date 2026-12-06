import {
  folderChooser,
  type FolderChooser,
  type ProjectsFolder,
} from '../../../application/projects-folder';
import { aChooserGivingTheFolder } from '../../../test-helpers/folders/folders';
import { root } from '../../test-helpers/staging';
import { renderProjectsFolder } from './projects-folder.dom';
import { theProjectsFolderName } from '../../test-helpers/folders';

export interface Staged {
  readonly chooser?: FolderChooser;
  readonly chosen?: (folder: ProjectsFolder) => Promise<void>;
}

export const mountFolderQuestion = (staged: Staged = {}): void => {
  const mounted = renderProjectsFolder({
    chooser: staged.chooser ?? folderChooser(aChooserGivingTheFolder(theProjectsFolderName)),
    chosen: staged.chosen ?? (() => Promise.resolve()),
  });
  root('main').append(mounted.element);
};
