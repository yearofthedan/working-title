import type { ProjectsFolder, StartedProject } from '../../../application/projects-folder';
import { html } from '../../markup/lit';
import { rootOf } from '../../markup/render-template.dom';
import { strings } from '../../strings/strings';
import { shownTitles } from './project-list';
import { renderStartAProject } from './start-a-project/start-a-project.dom';

export interface ProjectListHooks {
  readonly folder: ProjectsFolder;
  readonly start: (title: string, started: StartedProject) => Promise<void>;
}

export interface ProjectList {
  readonly element: HTMLElement;
}

export const renderProjectList = (hooks: ProjectListHooks): ProjectList => {
  const titles = shownTitles(hooks.folder.titles);
  const element = rootOf(
    html`<section class="project-list" aria-labelledby="project-list-heading">
      <h2 id="project-list-heading">${strings.projectList.inFolder(hooks.folder.name)}</h2>
      <p>${strings.projectList.none}</p>
      <ul>
        <li><button type="button">${strings.projectList.startAProject}</button></li>
        ${titles.map((title) => html`<li>${title}</li>`)}
      </ul>
    </section>`,
    HTMLElement,
  );
  const none = element.querySelector('p')!;
  const row = element.querySelector('li')!;
  const button = element.querySelector('button')!;

  const backToTheButton = (): void => {
    none.hidden = titles.length > 0;
    row.replaceChildren(button);
  };

  const openTheRow = (): void => {
    const started = renderStartAProject({
      folder: hooks.folder,
      start: hooks.start,
      cancelled: () => {
        backToTheButton();
        button.focus();
      },
    });
    none.hidden = true;
    row.replaceChildren(started.element);
    started.focus();
  };

  button.addEventListener('click', () => openTheRow());
  backToTheButton();

  return { element };
};
