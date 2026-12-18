import type { FolderChooser, ProjectsFolder } from '../../application/projects-folder';
import { html } from '../markup/lit';
import { rootOf } from '../markup/render-template.dom';
import { renderProjectsFolder } from './projects-folder/projects-folder.dom';
import { renderProjectList } from './project-list/project-list.dom';

export interface YourProjectsHooks {
  readonly chooser: FolderChooser;
  readonly showingYourProjects: (draw: () => void) => Promise<void>;
  readonly start: (title: string) => Promise<void>;
}

export interface YourProjects {
  readonly element: HTMLElement;
}

export const renderYourProjects = (hooks: YourProjectsHooks): YourProjects => {
  const element = rootOf(html`<div class="your-projects"></div>`, HTMLDivElement);

  const showTheList = (folder: ProjectsFolder): void => {
    element.replaceChildren(renderProjectList({ folder, start: hooks.start }).element);
  };

  element.replaceChildren(
    renderProjectsFolder({
      chooser: hooks.chooser,
      chosen: (folder) => hooks.showingYourProjects(() => showTheList(folder)),
    }).element,
  );

  return { element };
};
