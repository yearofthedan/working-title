import { describe, expect, it } from 'vite-plus/test';
import type {
  KeptProjectsFolder,
  ListedProject,
  ProjectsFolder,
  ReconnectedProjectsFolder,
  StartedProject,
} from '../../application/projects-folder/projects-folder';
import { anEmptyFolderNamed } from '../../test-helpers/folders/folders';
import { vitestBrowserDriver } from '../test-helpers/vitest-browser.driver';
import { aProjectFolder, aProjectsFolder } from './project-list/test-helpers/folders';
import { yourProjectsWriterOn } from './your-projects.dsl';
import { mountYourProjects } from './your-projects.harness';
import { theBrowsersProjects, yourProjects } from './your-projects.page-object';
import { theProjectsFolderName } from '../test-helpers/folders';

const driver = vitestBrowserDriver();
const writer = yourProjectsWriterOn(driver);

describe('choosing where the projects are kept', () => {
  it('asks until the writer chooses a folder, then shows the list of projects in it', async () => {
    await anEmptyFolderNamed(theProjectsFolderName);
    mountYourProjects();

    await expect.element(yourProjects().question.chooseAFolder).toBeInTheDocument();
    await expect.element(yourProjects().heading).toHaveTextContent('working-title');
    await expect
      .element(yourProjects().list(theProjectsFolderName).noProjectsYet)
      .not.toBeInTheDocument();

    await writer.choosesAFolder();

    await expect.element(yourProjects().heading).toHaveTextContent('Your projects');
    await expect
      .element(yourProjects().list(theProjectsFolderName).noProjectsYet)
      .toBeInTheDocument();
    await expect.element(yourProjects().question.chooseAFolder).not.toBeInTheDocument();
  });

  it('shows the list of projects right away where the app already holds the folder', async () => {
    mountYourProjects({
      kept: {
        kind: 'connected',
        folder: aProjectsFolder({ projects: [{ title: 'The Ferryman', name: 'The Ferryman' }] }),
      },
    });

    await expect.element(yourProjects().heading).toHaveTextContent('Your projects');
    await expect
      .element(yourProjects().list(theProjectsFolderName).project('The Ferryman'))
      .toBeInTheDocument();
    await expect.element(yourProjects().question.chooseAFolder).not.toBeInTheDocument();
  });

  it('passes the folder the start row made to the app', async () => {
    const passed: StartedProject[] = [];
    const theFolder = aProjectsFolder({
      start: (title) => Promise.resolve({ name: title, folder: aProjectFolder }),
    });
    mountYourProjects({
      chooser: {
        canChoose: true,
        choose: () => Promise.resolve({ kind: 'chosen', folder: theFolder }),
      },
      start: async (_title, started) => {
        passed.push(started);
      },
    });

    await writer.choosesAFolder();
    await writer.startsAProjectTitled('The Ferryman');

    await expect.poll(() => passed).toEqual([{ name: 'The Ferryman', folder: aProjectFolder }]);
  });
});

const couldNotOpen = 'Couldn’t open Writing. Only the projects kept in this browser are listed.';

describe('the projects folder not connected', () => {
  const theCopies: readonly ListedProject[] = [{ title: 'The Ferryman', name: 'Ferry' }];

  const disconnected = (
    answer: ReconnectedProjectsFolder = { kind: 'unanswered' },
    projects = theCopies,
  ): KeptProjectsFolder => ({
    kind: 'disconnected',
    name: theProjectsFolderName,
    projects,
    reconnect: async () => answer,
  });

  const refused =
    'Editing Writing wasn’t allowed, so only the projects kept in this browser are listed. Close the app and open it again to reconnect.';

  const list = yourProjects().list(theProjectsFolderName);

  it('lists the projects kept in the browser under the line, with no way to start one', async () => {
    mountYourProjects({ kept: disconnected() });

    await expect.element(yourProjects().heading).toHaveTextContent('Your projects');
    await expect
      .element(yourProjects().connection.line)
      .toHaveTextContent(
        'Writing isn’t connected, so only the projects kept in this browser are listed. Reconnect… Your browser will ask. If it offers to allow this on every visit, choose that so you aren’t asked again.',
      );
    await expect.element(list.project('The Ferryman')).toBeInTheDocument();
    await expect.element(list.startAProject).not.toBeInTheDocument();
    await expect.element(list.noProjectsYet).not.toBeVisible();
  });

  it('shows the line alone where the browser keeps no projects, as the folder may hold some', async () => {
    mountYourProjects({ kept: disconnected({ kind: 'unanswered' }, []) });

    await expect.element(yourProjects().connection.reconnect).toBeInTheDocument();
    await expect.element(list.screen).not.toBeInTheDocument();
  });

  it('opens a project from the browser, with no folder', async () => {
    const opened: [ProjectsFolder | undefined, ListedProject][] = [];
    mountYourProjects({
      kept: disconnected(),
      open: async (folder, project) => {
        opened.push([folder, project]);
        return true;
      },
    });

    await writer.opensTheProject('The Ferryman');

    await expect
      .poll(() => opened)
      .toEqual([[undefined, { title: 'The Ferryman', name: 'Ferry' }]]);
  });

  it('lists every project in the folder once it is reconnected, and takes the line away', async () => {
    const folder = aProjectsFolder({
      projects: [
        { title: 'Salt Road', name: 'Salt Road' },
        { title: 'The Ferryman', name: 'Ferry' },
      ],
    });
    mountYourProjects({ kept: disconnected({ kind: 'connected', folder }) });

    await writer.reconnectsTheProjectsFolder();

    await expect.element(list.project('Salt Road')).toBeInTheDocument();
    await expect.element(list.project('The Ferryman')).toBeInTheDocument();
    await expect.element(list.startAProject).toBeInTheDocument();
    await expect.element(yourProjects().connection.line).not.toBeInTheDocument();
  });

  it('keeps the browser’s projects listed where the writer closes the browser’s question', async () => {
    mountYourProjects({ kept: disconnected() });

    await writer.reconnectsTheProjectsFolder();

    await expect.element(yourProjects().connection.reconnect).toBeInTheDocument();
    await expect.element(list.project('The Ferryman')).toBeInTheDocument();
  });

  it('keeps the browser’s projects listed where the writer does not allow it', async () => {
    mountYourProjects({ kept: disconnected({ kind: 'refused' }) });

    await writer.reconnectsTheProjectsFolder();

    await expect.element(yourProjects().connection.line).toHaveTextContent(refused);
    await expect.element(list.project('The Ferryman')).toBeInTheDocument();
  });

  it('lists the browser’s projects, with no Reconnect, where the browser has already refused', async () => {
    mountYourProjects({
      kept: { kind: 'refused', name: theProjectsFolderName, projects: theCopies },
    });

    await expect.element(yourProjects().connection.line).toHaveTextContent(refused);
    await expect.element(yourProjects().connection.reconnect).not.toBeInTheDocument();
    await expect.element(list.project('The Ferryman')).toBeInTheDocument();
  });

  it('keeps the browser’s projects listed where the reconnected folder cannot be read', async () => {
    mountYourProjects({
      kept: disconnected({ kind: 'unlisted', name: theProjectsFolderName, projects: theCopies }),
    });

    await writer.reconnectsTheProjectsFolder();

    await expect.element(yourProjects().connection.line).toHaveTextContent(couldNotOpen);
    await expect.element(yourProjects().choosingAgain.chooseAFolder).toBeInTheDocument();
    await expect.element(list.project('The Ferryman')).toBeInTheDocument();
  });

  it('asks where the projects are kept where the reconnected folder cannot be read and the browser keeps none', async () => {
    mountYourProjects({ kept: disconnected({ kind: 'missing' }, []) });

    await writer.reconnectsTheProjectsFolder();

    await expect.element(yourProjects().question.chooseAFolder).toBeInTheDocument();
    await expect.element(yourProjects().heading).toHaveTextContent('working-title');
    await expect.element(yourProjects().connection.line).not.toBeInTheDocument();
  });
});

describe('the projects folder not opened', () => {
  const theCopies: readonly ListedProject[] = [{ title: 'The Ferryman', name: 'Ferry' }];
  const list = yourProjects().list(theProjectsFolderName);

  it('lists the browser’s projects under the line, with a way to choose a folder and none to start a project', async () => {
    mountYourProjects({
      kept: { kind: 'unlisted', name: theProjectsFolderName, projects: theCopies },
    });

    await expect.element(yourProjects().heading).toHaveTextContent('Your projects');
    await expect.element(yourProjects().connection.line).toHaveTextContent(couldNotOpen);
    await expect.element(yourProjects().choosingAgain.chooseAFolder).toBeInTheDocument();
    await expect.element(yourProjects().question.screen).not.toBeInTheDocument();
    await expect.element(list.project('The Ferryman')).toBeInTheDocument();
    await expect.element(list.startAProject).not.toBeInTheDocument();
  });

  it('heads the list “In this browser” where the app has no folder to name', async () => {
    mountYourProjects({ kept: { kind: 'unlisted', name: undefined, projects: theCopies } });

    await expect.element(theBrowsersProjects().project('The Ferryman')).toBeInTheDocument();
  });

  it('lists every project in the folder the writer chooses, and takes the line away', async () => {
    const folder = aProjectsFolder({
      projects: [
        { title: 'Salt Road', name: 'Salt Road' },
        { title: 'The Ferryman', name: 'Ferry' },
      ],
    });
    mountYourProjects({
      kept: { kind: 'unlisted', name: undefined, projects: theCopies },
      chooser: { canChoose: true, choose: async () => ({ kind: 'chosen', folder }) },
    });

    await writer.choosesAFolder();

    await expect.element(list.project('Salt Road')).toBeInTheDocument();
    await expect.element(list.startAProject).toBeInTheDocument();
    await expect.element(yourProjects().connection.line).not.toBeInTheDocument();
    await expect.element(yourProjects().choosingAgain.chooseAFolder).not.toBeInTheDocument();
  });
});
