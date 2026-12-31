import type { ListedProject } from '../../../application/projects-folder/projects-folder';
import { strings } from '../../toolkit/strings/strings';

export const shownProjects = (projects: readonly ListedProject[]): readonly ListedProject[] =>
  projects
    .map((project) =>
      project.title === '' ? { ...project, title: strings.project.untitledTitle } : project,
    )
    .sort(
      (one, other) => one.title.localeCompare(other.title) || one.name.localeCompare(other.name),
    );
