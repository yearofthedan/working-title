import { describe, expect, it } from 'vite-plus/test';
import { shownProjects } from './project-list';

const listed = (...titles: readonly string[]) =>
  titles.map((title) => ({ title, name: `${title} folder` }));

describe('the projects the project list shows', () => {
  it('shows a project with no title as "Untitled project", keeping its folder', () => {
    expect(shownProjects([{ title: '', name: 'Untitled project 2' }])).toEqual([
      { title: 'Untitled project', name: 'Untitled project 2' },
    ]);
  });

  it('sorts the projects by title alphabetically, whatever their case', () => {
    expect(shownProjects(listed('Salt Year', 'The Ferryman', 'a', 'B'))).toEqual(
      listed('a', 'B', 'Salt Year', 'The Ferryman'),
    );
  });
});
