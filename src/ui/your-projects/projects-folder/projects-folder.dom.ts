import type { FolderChooser, ProjectsFolder } from '../../../application/projects-folder';
import { errorIcon } from '../../icons/error.dom';
import { html } from '../../markup/lit';
import { rootOf } from '../../markup/render-template.dom';
import { strings } from '../../strings/strings';
import { refusalFor } from './projects-folder';

export interface ProjectsFolderHooks {
  readonly chooser: FolderChooser;
  readonly chosen: (folder: ProjectsFolder) => Promise<void>;
}

export interface ProjectsFolderQuestion {
  readonly element: HTMLElement;
}

export const renderProjectsFolder = (hooks: ProjectsFolderHooks): ProjectsFolderQuestion => {
  const element = rootOf(
    html`<section class="projects-folder" aria-labelledby="projects-folder-heading">
      <h2 id="projects-folder-heading">${strings.projectsFolder.heading}</h2>
      <p>${strings.projectsFolder.whatWorkingTitleIs}</p>
      <p>${strings.projectsFolder.whereProjectsAreKept}</p>
      <button type="button">${strings.projectsFolder.chooseAFolder}</button>
      <p role="alert"></p>
      <p>${strings.projectsFolder.chromeWillAsk}</p>
    </section>`,
    HTMLElement,
  );
  const choose = element.querySelector('button')!;
  const refusal = element.querySelector('p[role="alert"]')!;

  let choosing = false;
  const chooseTheFolder = async (): Promise<void> => {
    if (choosing) return;
    choosing = true;
    try {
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
    } finally {
      choosing = false;
    }
  };

  choose.addEventListener('click', () => void chooseTheFolder());

  return { element };
};
