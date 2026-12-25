import { describe, expect, it } from 'vite-plus/test';
import type { StartedProject } from '../../application/projects-folder';
import { anEmptyFolderNamed } from '../../test-helpers/folders/folders';
import { vitestBrowserDriver } from '../test-helpers/vitest-browser.driver';
import { aProjectFolder, aProjectsFolder } from './project-list/test-helpers/folders';
import { yourProjectsWriterOn } from './your-projects.dsl';
import { mountYourProjects } from './your-projects.harness';
import { yourProjects } from './your-projects.page-object';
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
      folder: aProjectsFolder({ projects: [{ title: 'The Ferryman', name: 'The Ferryman' }] }),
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
      chooser: { choose: () => Promise.resolve({ kind: 'chosen', folder: theFolder }) },
      start: async (_title, started) => {
        passed.push(started);
      },
    });

    await writer.choosesAFolder();
    await writer.startsAProjectTitled('The Ferryman');

    await expect.poll(() => passed).toEqual([{ name: 'The Ferryman', folder: aProjectFolder }]);
  });
});
