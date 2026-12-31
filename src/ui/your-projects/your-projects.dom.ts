import type {
  FolderChooser,
  KeptProjectsFolder,
  ListedProject,
  ProjectsFolder,
  StartedProject,
} from '../../application/projects-folder/projects-folder';
import { html } from '../toolkit/markup/lit';
import { rootOf } from '../toolkit/markup/render-template.dom';
import { strings } from '../toolkit/strings/strings';
import {
  renderProjectsConnection,
  type Reconnecting,
} from './projects-connection/projects-connection.dom';
import { renderProjectsFolder } from './projects-folder/projects-folder.dom';
import { renderProjectList } from './project-list/project-list.dom';
import './your-projects.css';

export interface YourProjectsHooks {
  readonly kept: KeptProjectsFolder;
  readonly chooser: FolderChooser;
  readonly showingYourProjects: (draw: () => void) => Promise<void>;
  readonly start: (title: string, started: StartedProject) => Promise<void>;
  readonly open: (folder: ProjectsFolder | undefined, project: ListedProject) => Promise<boolean>;
}

export interface YourProjects {
  readonly element: HTMLElement;
  readonly heading: HTMLElement;
}

type Disconnected = Extract<KeptProjectsFolder, { kind: 'disconnected' }>;
type NotListed = Extract<KeptProjectsFolder, { kind: 'disconnected' | 'refused' | 'unlisted' }>;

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
        starting: { folder, start: hooks.start },
        open: (project) => hooks.open(folder, project),
      }).element,
    );
  };

  const choosing = (again: boolean): HTMLElement =>
    renderProjectsFolder({
      chooser: hooks.chooser,
      chosen: (folder) => hooks.showingYourProjects(() => showTheList(folder)),
      again,
    }).element;

  const showTheQuestion = (): void => {
    name.textContent = strings.yourProjects.appTitle;
    element.replaceChildren(choosing(false));
  };

  const reconnecting = async (kept: Disconnected): Promise<Reconnecting> => {
    const answer = await kept.reconnect();
    if (answer.kind === 'connected') {
      await hooks.showingYourProjects(() => showTheList(answer.folder));
    } else if (answer.kind === 'missing') {
      await hooks.showingYourProjects(showTheQuestion);
    } else if (answer.kind === 'unlisted') {
      await hooks.showingYourProjects(() => showTheBrowsersProjects(answer));
    }
    return answer.kind;
  };

  const showTheBrowsersProjects = (kept: NotListed): void => {
    name.textContent = strings.yourProjects.yourProjectsTitle;
    const line = renderProjectsConnection(
      kept.kind === 'disconnected' ? { ...kept, reconnect: () => reconnecting(kept) } : kept,
    );
    const list = renderProjectList({
      folder: kept,
      open: (project) => hooks.open(undefined, project),
    });
    element.replaceChildren(
      line.element,
      ...(kept.kind === 'unlisted' ? [choosing(true)] : []),
      ...(kept.projects.length === 0 ? [] : [list.element]),
    );
  };

  if (hooks.kept.kind === 'connected') showTheList(hooks.kept.folder);
  else if (hooks.kept.kind === 'missing') showTheQuestion();
  else showTheBrowsersProjects(hooks.kept);

  return { element, heading };
};
