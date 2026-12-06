import type { FolderChooser, ProjectsFolder } from '../../../application/projects-folder';
import { errorIcon } from '../../icons/error.dom';
import { strings } from '../../strings/strings';
import { refusalFor } from './projects-folder';

export interface ProjectsFolderHooks {
  readonly chooser: FolderChooser;
  readonly chosen: (folder: ProjectsFolder) => Promise<void>;
}

export interface ProjectsFolderQuestion {
  readonly element: HTMLElement;
}

const paragraph = (text: string): HTMLParagraphElement => {
  const said = document.createElement('p');
  said.textContent = text;
  return said;
};

export const renderProjectsFolder = (hooks: ProjectsFolderHooks): ProjectsFolderQuestion => {
  const element = document.createElement('section');
  element.className = 'projects-folder';
  const name = document.createElement('h2');
  name.id = 'projects-folder-heading';
  name.textContent = strings.projectsFolder.heading;
  element.setAttribute('aria-labelledby', name.id);
  const choose = document.createElement('button');
  choose.type = 'button';
  choose.textContent = strings.projectsFolder.chooseAFolder;
  const refusal = paragraph('');
  refusal.setAttribute('role', 'alert');

  const chooseTheFolder = async (): Promise<void> => {
    const choice = await hooks.chooser.choose();
    if (choice.kind === 'unavailable') {
      refusal.replaceChildren(
        errorIcon(),
        document.createTextNode(strings.projectsFolder.noFolderPicker),
      );
      return;
    }
    if (choice.kind === 'failed') {
      refusal.replaceChildren(
        errorIcon(),
        document.createTextNode(strings.projectsFolder.couldNotOpenTheFolder),
      );
      return;
    }
    if (choice.kind === 'none') return;
    if (choice.kind === 'own') {
      refusal.replaceChildren(errorIcon(), document.createTextNode(refusalFor(choice.title)));
      return;
    }
    await hooks.chosen(choice.folder);
  };

  choose.addEventListener('click', () => void chooseTheFolder());
  element.append(
    name,
    paragraph(strings.projectsFolder.whatWorkingTitleIs),
    paragraph(strings.projectsFolder.whereProjectsAreKept),
    choose,
    refusal,
    paragraph(strings.projectsFolder.chromeWillAsk),
  );

  return { element };
};
