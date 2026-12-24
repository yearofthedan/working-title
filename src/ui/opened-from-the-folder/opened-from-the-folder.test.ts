import { describe, expect, it } from 'vite-plus/test';
import { linesFor } from './opened-from-the-folder';

const aRehomed = (children: number) => ({
  name: 'Beat 6',
  children,
  childLabel: 'Scene',
  childPlural: 'Scenes',
  lostLabel: 'Beat',
});

describe('what the writer is told after a project opens from its folder', () => {
  it('says nothing when every file opened', () => {
    expect(linesFor('The Ferryman', 'The Ferryman', [], [])).toEqual([]);
  });

  it('names the one file it couldn’t open', () => {
    expect(linesFor('The Ferryman', 'The Ferryman', ['beat/Beat 4.md'], [])).toEqual([
      'working-title couldn’t open 1 file in The Ferryman’s folder: beat/Beat 4.md. It’s left as it is.',
    ]);
  });

  it('names every file it couldn’t open', () => {
    expect(
      linesFor('The Ferryman', 'The Ferryman', ['beat/Beat 4.md', 'scene/Scene 1.md'], []),
    ).toEqual([
      'working-title couldn’t open 2 files in The Ferryman’s folder: beat/Beat 4.md, scene/Scene 1.md. They’re left as they are.',
    ]);
  });

  it('names a project with no title by its folder', () => {
    expect(linesFor('', 'Untitled project 2', ['beat/Beat 4.md'], [])[0]).toContain(
      'in Untitled project 2’s folder',
    );
  });

  it('says which new piece holds the pieces whose parent’s file was missing', () => {
    expect(linesFor('The Ferryman', 'The Ferryman', [], [aRehomed(2)])).toEqual([
      'Beat 6 holds 2 scenes whose beat’s file wasn’t in the folder.',
    ]);
  });

  it('counts one such piece in the singular', () => {
    expect(linesFor('The Ferryman', 'The Ferryman', [], [aRehomed(1)])).toEqual([
      'Beat 6 holds 1 scene whose beat’s file wasn’t in the folder.',
    ]);
  });
});
