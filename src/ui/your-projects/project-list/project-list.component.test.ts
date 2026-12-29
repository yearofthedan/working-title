import { describe, expect, it } from 'vite-plus/test';
import { theProjectsFolderName } from '../../test-helpers/folders';
import { vitestBrowserDriver } from '../../test-helpers/vitest-browser.driver';
import { projectListWriterOn } from './project-list.dsl';
import { mountProjectList } from './project-list.harness';
import { theProjectList } from './project-list.page-object';
import { aProjectsFolder } from './test-helpers/folders';

const listed = (...titles: readonly string[]) => titles.map((title) => ({ title, name: title }));

const driver = vitestBrowserDriver();
const writer = projectListWriterOn(driver);

describe('the projects in the folder', () => {
  it('lists no projects, and puts the start row in their place until the writer cancels', async () => {
    mountProjectList();
    const list = theProjectList(theProjectsFolderName);

    await expect.element(list.noProjectsYet).toBeVisible();

    await writer.startsAProject();

    await expect.element(list.row.said).toBeInTheDocument();
    await expect.element(list.noProjectsYet).not.toBeVisible();

    await writer.cancelsTheStart();

    await expect.element(list.startAProject).toHaveFocus();
    await expect.element(list.noProjectsYet).toBeVisible();
  });

  it('does not say "No projects yet." beside the projects in the folder', async () => {
    mountProjectList({
      folder: aProjectsFolder({ projects: listed('The Ferryman', 'Salt Year') }),
    });
    const list = theProjectList(theProjectsFolderName);

    await expect.element(list.noProjectsYet).not.toBeVisible();
  });

  it('keeps the titles and hides "No projects yet." while the start row is open', async () => {
    mountProjectList({
      folder: aProjectsFolder({ projects: listed('The Ferryman', 'Salt Year') }),
    });
    const list = theProjectList(theProjectsFolderName);

    await writer.startsAProject();

    await expect.element(list.row.said).toBeInTheDocument();
    await expect.element(list.noProjectsYet).not.toBeVisible();
    await expect
      .element(list.listedTitles.first())
      .toHaveTextContent('Salt Year Writing › Salt Year');
    await expect
      .element(list.listedTitles.last())
      .toHaveTextContent('The Ferryman Writing › The Ferryman');
  });

  it('keeps "No projects yet." hidden after a start is cancelled where there are projects', async () => {
    mountProjectList({
      folder: aProjectsFolder({ projects: listed('The Ferryman', 'Salt Year') }),
    });
    const list = theProjectList(theProjectsFolderName);

    await writer.startsAProject();
    await writer.cancelsTheStart();

    await expect.element(list.startAProject).toHaveFocus();
    await expect.element(list.noProjectsYet).not.toBeVisible();
  });
});

describe('opening a project from the list', () => {
  it('opens the project the writer chose, by its folder', async () => {
    const opened: string[] = [];
    mountProjectList({
      folder: aProjectsFolder({
        projects: [
          { title: 'The Ferryman', name: 'Ferry' },
          { title: 'Salt Year', name: 'Salt Year' },
        ],
      }),
      open: async (project) => {
        opened.push(project.name);
        return true;
      },
    });

    await writer.opensTheProject('The Ferryman');

    await expect.poll(() => opened).toEqual(['Ferry']);
    await expect.element(theProjectList(theProjectsFolderName).refusal).toBeEmptyDOMElement();
  });

  it('says so when the project could not be opened', async () => {
    mountProjectList({
      folder: aProjectsFolder({ projects: listed('The Ferryman') }),
      open: async () => false,
    });

    await writer.opensTheProject('The Ferryman');

    await expect
      .element(theProjectList(theProjectsFolderName).refusal)
      .toHaveTextContent('Couldn’t open The Ferryman. Check that its folder is still in this one.');
  });
});
