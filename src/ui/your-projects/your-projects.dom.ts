import type {
  FolderChooser,
  ListedProject,
  ProjectsFolder,
  StartedProject,
} from '../../application/projects-folder';
import { html } from '../markup/lit';
import { rootOf } from '../markup/render-template.dom';
import { strings } from '../strings/strings';
import { renderProjectsFolder } from './projects-folder/projects-folder.dom';
import { renderProjectList } from './project-list/project-list.dom';

export interface YourProjectsHooks {
  readonly folder?: ProjectsFolder;
  readonly chooser: FolderChooser;
  readonly showingYourProjects: (draw: () => void) => Promise<void>;
  readonly start: (title: string, started: StartedProject) => Promise<void>;
  readonly open: (folder: ProjectsFolder, project: ListedProject) => Promise<boolean>;
}

export interface YourProjects {
  readonly element: HTMLElement;
  readonly heading: HTMLElement;
}

export const renderYourProjects = (hooks: YourProjectsHooks): YourProjects => {
  const element = rootOf(html`<div class="your-projects"></div>`, HTMLDivElement);
  const heading = rootOf(
    html`<header><h1>${strings.yourProjects.appTitle}</h1></header>`,
    HTMLElement,
  );
  const name = heading.querySelector('h1')!;

  const showTheList = (folder: ProjectsFolder): void => {
    name.textContent = strings.yourProjects.yourProjectsTitle;
    element.replaceChildren(
      renderProjectList({
        folder,
        start: hooks.start,
        open: (project) => hooks.open(folder, project),
      }).element,
    );
  };

  if (hooks.folder === undefined) {
    element.replaceChildren(
      renderProjectsFolder({
        chooser: hooks.chooser,
        chosen: (folder) => hooks.showingYourProjects(() => showTheList(folder)),
      }).element,
    );
  } else {
    showTheList(hooks.folder);
  }

  return { element, heading };
};
