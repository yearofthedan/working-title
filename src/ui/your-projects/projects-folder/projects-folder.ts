import { strings } from '../../toolkit/strings/strings';

export const refusalFor = (ownTitle: string): string =>
  strings.projectsFolder.ownFolder(ownTitle === '' ? strings.project.untitledTitle : ownTitle);
