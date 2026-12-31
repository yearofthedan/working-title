import type {
  FolderChooser,
  ProjectsFolder,
} from '../../../application/projects-folder/projects-folder';
import { errorIcon } from '../../toolkit/icons/error.dom';
import { html } from '../../toolkit/markup/lit';
import { rootOf } from '../../toolkit/markup/render-template.dom';
import { strings } from '../../toolkit/strings/strings';
import { refusalFor } from './projects-folder';
import './projects-folder.css';

export interface ProjectsFolderHooks {
  readonly chooser: FolderChooser;
  readonly chosen: (folder: ProjectsFolder) => Promise<void>;
  readonly again?: boolean;
}

export interface ProjectsFolderQuestion {
  readonly element: HTMLElement;
}

export const renderProjectsFolder = (hooks: ProjectsFolderHooks): ProjectsFolderQuestion => {
  if (!hooks.chooser.canChoose) {
    return {
      element: rootOf(
        html`<section class="projects-folder" aria-labelledby="projects-folder-heading">
          <h2 id="projects-folder-heading">${strings.projectsFolder.noFolders.heading}</h2>
          <p>${strings.projectsFolder.whatWorkingTitleIs}</p>
          <p>${strings.projectsFolder.noFolders.whereToOpen}</p>
        </section>`,
        HTMLElement,
      ),
    };
  }
  const choosing = html`<button type="button">${strings.projectsFolder.chooseAFolder}</button>
    <p role="alert"></p>`;
  const element = rootOf(
    hooks.again === true
      ? html`<div class="choosing-again">${choosing}</div>`
      : html`<section class="projects-folder" aria-labelledby="projects-folder-heading">
          <h2 id="projects-folder-heading">${strings.projectsFolder.heading}</h2>
          <p>${strings.projectsFolder.whatWorkingTitleIs}</p>
          <p>${strings.projectsFolder.whereProjectsAreKept}</p>
          ${choosing}
          <p>${strings.projectsFolder.chromeWillAsk}</p>
        </section>`,
    HTMLElement,
  );
  const choose = element.querySelector('button')!;
  const refusal = element.querySelector('p[role="alert"]')!;

  let asking = false;
  const chooseTheFolder = async (): Promise<void> => {
    if (asking) return;
    asking = true;
    try {
      const choice = await hooks.chooser.choose();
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
      asking = false;
    }
  };

  choose.addEventListener('click', () => void chooseTheFolder());

  return { element };
};
