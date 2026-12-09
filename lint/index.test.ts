import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, matchesGlob } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import { overrides } from './index';

const repoRoot = join(import.meta.dirname, '..');

const filesGitKeeps = (): string[] =>
  execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    cwd: repoRoot,
    encoding: 'utf8',
  })
    .split('\0')
    .filter((file) => file !== '' && existsSync(join(repoRoot, file)));

describe('every lint override', () => {
  it('matches each glob in its files list to an existing file that git does not ignore', () => {
    const files = filesGitKeeps();
    const unmatched = overrides.flatMap((override) =>
      override.files.filter((glob) => !files.some((file) => matchesGlob(file, glob))),
    );

    expect(unmatched, 'these lint override globs match no file').toEqual([]);
  });
});
