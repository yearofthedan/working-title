import { whereTheProjectsAreKept } from './projects-folder/projects-folder.page-object';
import { theProjectList } from './project-list/project-list.page-object';

export const yourProjects = () => ({
  question: whereTheProjectsAreKept(),
  list: theProjectList,
});
