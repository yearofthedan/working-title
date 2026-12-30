import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import type { ProjectsFolder } from '../../../../application/projects-folder/projects-folder';
import { aProjectFolder } from '../test-helpers/folders';
import { theNameReads, thePauseBeforeReading } from './start-a-project';

const aFolderCounting = (asked: string[]): ProjectsFolder => ({
  name: 'Writing',
  projects: [],
  nameFor: (title) => {
    asked.push(title);
    return Promise.resolve(title === '' ? 'Untitled project' : title);
  },
  start: (title) => Promise.resolve({ name: title, folder: aProjectFolder }),
  folderFor: () => Promise.resolve(undefined),
  open: () => Promise.resolve(undefined),
});

afterEach(() => {
  vi.useRealTimers();
});

describe('reading the folder for a name', () => {
  it('reads the folder once when several letters are typed inside the pause', async () => {
    vi.useFakeTimers();
    const asked: string[] = [];
    const shown: (string | undefined)[] = [];
    let typed = '';
    const reads = theNameReads(
      aFolderCounting(asked),
      () => typed,
      () => true,
      (name) => shown.push(name),
    );

    void reads.readTheName();
    await vi.advanceTimersByTimeAsync(0);
    expect(asked).toEqual(['']);

    typed = 'The Fer';
    reads.readAfterThePause();
    await vi.advanceTimersByTimeAsync(0);
    expect(asked).toEqual(['']);

    typed = 'The Ferryman';
    reads.readAfterThePause();
    await vi.advanceTimersByTimeAsync(0);
    expect(asked).toEqual(['']);

    await vi.advanceTimersByTimeAsync(thePauseBeforeReading);

    expect(asked).toEqual(['', 'The Ferryman']);
    expect(shown).toEqual(['Untitled project', 'The Ferryman']);
  });
});
