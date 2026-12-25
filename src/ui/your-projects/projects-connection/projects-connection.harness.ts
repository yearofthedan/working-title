import { root } from '../../test-helpers/staging';
import { renderProjectsConnection, type ProjectsConnectionHooks } from './projects-connection.dom';

export const mountTheProjectsConnection = (staged: ProjectsConnectionHooks): void => {
  root('main').append(renderProjectsConnection(staged).element);
};
