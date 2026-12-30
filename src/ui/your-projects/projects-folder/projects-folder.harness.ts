import {
  folderChooser,
  type FolderChooser,
  type ProjectsFolder,
} from '../../../application/projects-folder/projects-folder';
import { aChooserGivingTheFolder } from '../../../test-helpers/folders/folders';
import { root } from '../../test-helpers/staging';
import { renderProjectsFolder } from './projects-folder.dom';
import { theProjectsFolderName } from '../../test-helpers/folders';

export interface Staged {
  readonly chooser?: FolderChooser;
  readonly chosen?: (folder: ProjectsFolder) => Promise<void>;
  readonly again?: boolean;
}

export const mountFolderQuestion = (staged: Staged = {}): void => {
  const mounted = renderProjectsFolder({
    chooser: staged.chooser ?? folderChooser(aChooserGivingTheFolder(theProjectsFolderName)),
    chosen: staged.chosen ?? (() => Promise.resolve()),
    again: staged.again,
  });
  root('main').append(mounted.element);
};
