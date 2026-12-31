import type {
  ProjectsFolder,
  StartedProject,
} from '../../../../application/projects-folder/projects-folder';
import { html } from '../../../toolkit/markup/lit';
import { rootOf } from '../../../toolkit/markup/render-template.dom';
import { strings } from '../../../toolkit/strings/strings';
import { theNameReads } from './start-a-project';
import './start-a-project.css';

export interface StartAProjectHooks {
  readonly folder: ProjectsFolder;
  readonly start: (title: string, started: StartedProject) => Promise<void>;
  readonly cancelled: () => void;
}

export interface StartAProject {
  readonly element: HTMLElement;
  focus(): void;
}

export const renderStartAProject = (hooks: StartAProjectHooks): StartAProject => {
  const { willMakeAFolder, madeAFolder } = strings.startAProject;
  const form = rootOf(
    html`<form class="start-a-project">
      <label for="start-a-project-title">${strings.startAProject.title}</label>
      <input
        id="start-a-project-title"
        type="text"
        placeholder=${strings.project.untitledTitle}
        autocomplete="off"
      />
      <p>${willMakeAFolder.before}<b></b>${willMakeAFolder.after(hooks.folder.name)}</p>
      <div class="actions">
        <button type="submit">${strings.startAProject.start}</button>
        <button type="button">${strings.startAProject.cancel}</button>
      </div>
      <p role="alert"></p>
    </form>`,
    HTMLFormElement,
  );
  const title = form.querySelector('input')!;
  const said = form.querySelector('p')!;
  const named = form.querySelector('b')!;
  const cancel = form.querySelector('button[type="button"]')!;
  const failed = form.querySelector('p[role="alert"]')!;

  let starting = false;
  let made: { readonly title: string; readonly started: StartedProject } | undefined;

  const showTheName = (name: string | undefined): void => {
    said.hidden = name === undefined;
    if (name !== undefined) named.textContent = name;
  };

  const reads = theNameReads(
    hooks.folder,
    () => title.value,
    () => made === undefined,
    showTheName,
  );

  void reads.readTheName();

  title.addEventListener('input', () => reads.readAfterThePause());

  const startTheProject = async (): Promise<void> => {
    starting = true;
    failed.replaceChildren();
    const typed = made?.title ?? title.value.trim();
    try {
      if (made === undefined) {
        title.readOnly = true;
        await reads.readAtOnce();
        const started = await hooks.folder.start(typed);
        made = { title: typed, started };
        title.value = made.title;
        said.replaceChildren(madeAFolder.before, named, madeAFolder.after(hooks.folder.name));
        showTheName(started.name);
      }
      try {
        await hooks.start(made.title, made.started);
      } catch {
        failed.textContent = strings.startAProject.couldNotOpenTheProject;
      }
    } catch {
      failed.textContent = strings.startAProject.couldNotMakeTheFolder;
      title.readOnly = false;
    } finally {
      starting = false;
    }
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (starting) return;
    void startTheProject();
  });
  cancel.addEventListener('click', () => hooks.cancelled());

  return { element: form, focus: () => title.focus() };
};
