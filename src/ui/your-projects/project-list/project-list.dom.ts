import type {
  ListedProject,
  ProjectsFolder,
  StartedProject,
  TheBrowsersProjects,
} from '../../../application/projects-folder/projects-folder';
import { errorIcon } from '../../toolkit/icons/error.dom';
import { html } from '../../toolkit/markup/lit';
import { rootOf } from '../../toolkit/markup/render-template.dom';
import { strings } from '../../toolkit/strings/strings';
import { shownProjects } from './project-list';
import { renderStartAProject } from './start-a-project/start-a-project.dom';
import './project-list.css';

export interface ProjectListHooks {
  readonly folder: TheBrowsersProjects;
  readonly starting?: {
    readonly folder: ProjectsFolder;
    readonly start: (title: string, started: StartedProject) => Promise<void>;
  };
  readonly open: (project: ListedProject) => Promise<boolean>;
}

export interface ProjectList {
  readonly element: HTMLElement;
}

export const renderProjectList = (hooks: ProjectListHooks): ProjectList => {
  const { starting } = hooks;
  const projects = shownProjects(hooks.folder.projects);
  const { inFolder, inThisBrowser } = strings.projectList;
  const { name } = hooks.folder;
  const element = rootOf(
    html`<section class="project-list" aria-labelledby="project-list-heading">
      <h2 id="project-list-heading">${name === undefined ? inThisBrowser : inFolder(name)}</h2>
      <p>${strings.projectList.none}</p>
      <p role="alert"></p>
      <ul>
        ${
          starting === undefined
            ? []
            : html`<li><button type="button">${strings.projectList.startAProject}</button></li>`
        }
        ${projects.map(
          (project, at) =>
            html`<li class="project">
              <button type="button" aria-describedby="project-folder-${at}">
                ${project.title}
              </button>
              <p class="folder" id="project-folder-${at}">
                ${name === undefined ? project.name : strings.projectList.path(name, project.name)}
              </p>
            </li>`,
        )}
      </ul>
    </section>`,
    HTMLElement,
  );
  const none = element.querySelector('p')!;
  const refusal = element.querySelector('p[role="alert"]')!;
  const projectButtons = [...element.querySelectorAll('.project button')];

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

  none.hidden = projects.length > 0;
  if (starting === undefined) return { element };

  const row = element.querySelector('li')!;
  const button = element.querySelector('button')!;

  const backToTheButton = (): void => {
    none.hidden = projects.length > 0;
    row.replaceChildren(button);
  };

  const openTheRow = (): void => {
    const started = renderStartAProject({
      folder: starting.folder,
      start: starting.start,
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

  return { element };
};
