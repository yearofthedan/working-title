import { root } from '../../test-helpers/staging';
import { renderProjectsConnection, type ProjectsConnectionHooks } from './projects-connection.dom';

export const mountTheProjectsConnection = (staged: Partial<ProjectsConnectionHooks> = {}): void => {
  const mounted = renderProjectsConnection({
    folder: 'Writing',
    reconnect: async () => 'unanswered',
    ...staged,
  });
  root('main').append(mounted.element);
};
