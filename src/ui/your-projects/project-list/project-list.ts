import { strings } from '../../strings/strings';

export const shownTitles = (titles: readonly string[]): readonly string[] =>
  titles
    .map((title) => (title === '' ? strings.project.untitledTitle : title))
    .sort((one, other) => one.localeCompare(other));
