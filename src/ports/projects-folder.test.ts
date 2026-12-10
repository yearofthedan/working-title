import { describe, expect, it } from 'vite-plus/test';
import { FolderFileNotOurs } from './projects-folder';

describe('a file the app did not write', () => {
  it('names itself, so a log names the refusal and not Error', () => {
    expect(new FolderFileNotOurs('beat/Beat 2.md holds text this app did not write').name).toBe(
      'FolderFileNotOurs',
    );
  });
});
