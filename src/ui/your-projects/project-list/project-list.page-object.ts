import * as browser from 'vite-plus/test/browser';
import { theStartRow } from './start-a-project/start-a-project.page-object';

export const theProjectList = (folder: string) => {
  const screen = browser.page.getByRole('region', {
    name: `In ${folder}`,
    exact: true,
    includeHidden: true,
  });
  return {
    screen,
    noProjectsYet: screen.getByText('No projects yet.', { exact: true }),
    startAProject: screen.getByRole('button', {
      name: 'Start a project',
      exact: true,
      includeHidden: true,
    }),
    listedTitles: screen
      .getByRole('listitem')
      .filter({
        hasNot: browser.page.getByRole('button', {
          name: 'Start a project',
          exact: true,
          includeHidden: true,
        }),
      })
      .filter({ hasNot: browser.page.getByRole('textbox', { includeHidden: true }) }),
    project: (title: string) =>
      screen.getByRole('button', { name: title, exact: true, includeHidden: true }),
    refusal: screen.getByRole('alert', { includeHidden: true }),
    row: theStartRow(),
  };
};
