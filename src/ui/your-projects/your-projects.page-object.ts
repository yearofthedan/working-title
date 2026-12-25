import * as browser from 'vite-plus/test/browser';
import { whereTheProjectsAreKept } from './projects-folder/projects-folder.page-object';
import { theProjectsConnection } from './projects-connection/projects-connection.page-object';
import { theProjectList } from './project-list/project-list.page-object';

const theHeading = browser.page.getByRole('heading', { level: 1, includeHidden: true });

export const yourProjects = () => ({
  heading: theHeading,
  question: whereTheProjectsAreKept(),
  connection: theProjectsConnection(),
  list: theProjectList,
});
