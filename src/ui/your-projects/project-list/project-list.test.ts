import { describe, expect, it } from 'vite-plus/test';
import { shownTitles } from './project-list';

describe('the titles the project list shows', () => {
  it('shows a project with no title as "Untitled project"', () => {
    expect(shownTitles([''])).toEqual(['Untitled project']);
  });

  it('sorts the titles alphabetically, whatever their case', () => {
    expect(shownTitles(['Salt Year', 'The Ferryman', 'a', 'B'])).toEqual([
      'a',
      'B',
      'Salt Year',
      'The Ferryman',
    ]);
  });
});
