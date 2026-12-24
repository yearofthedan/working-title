import type {
  ListedProject,
  ProjectsFolder,
  StartedProject,
} from '../../../application/projects-folder';
import { errorIcon } from '../../icons/error.dom';
import { html } from '../../markup/lit';
import { rootOf } from '../../markup/render-template.dom';
import { strings } from '../../strings/strings';
import { shownProjects } from './project-list';
import { renderStartAProject } from './start-a-project/start-a-project.dom';

export interface ProjectListHooks {
  readonly folder: ProjectsFolder;
  readonly start: (title: string, started: StartedProject) => Promise<void>;
  readonly open: (project: ListedProject) => Promise<boolean>;
}

export interface ProjectList {
  readonly element: HTMLElement;
}

export const renderProjectList = (hooks: ProjectListHooks): ProjectList => {
  const projects = shownProjects(hooks.folder.projects);
  const element = rootOf(
    html`<section class="project-list" aria-labelledby="project-list-heading">
      <h2 id="project-list-heading">${strings.projectList.inFolder(hooks.folder.name)}</h2>
      <p>${strings.projectList.none}</p>
      <p role="alert"></p>
      <ul>
        <li><button type="button">${strings.projectList.startAProject}</button></li>
        ${projects.map((project) => html`<li><button type="button">${project.title}</button></li>`)}
      </ul>
    </section>`,
    HTMLElement,
  );
  const none = element.querySelector('p')!;
  const refusal = element.querySelector('p[role="alert"]')!;
  const row = element.querySelector('li')!;
  const button = element.querySelector('button')!;
  const projectButtons = [...element.querySelectorAll('li + li button')];

  let opening = false;
  const openTheProject = async (project: ListedProject): Promise<void> => {
    if (opening) return;
    opening = true;
    refusal.replaceChildren();
    try {
      if (!(await hooks.open(project))) {
        refusal.replaceChildren(
          errorIcon(),
          document.createTextNode(strings.projectList.couldNotOpen(project.title)),
        );
      }
    } finally {
      opening = false;
    }
  };

  for (const [at, projectButton] of projectButtons.entries()) {
    const project = projects[at]!;
    projectButton.addEventListener('click', () => void openTheProject(project));
  }

  const backToTheButton = (): void => {
    none.hidden = projects.length > 0;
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
