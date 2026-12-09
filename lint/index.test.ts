import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, matchesGlob } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import { overrides } from './index';

const repoRoot = join(import.meta.dirname, '..');
const trackedFiles = execFileSync(
  'git',
  ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
  { cwd: repoRoot, encoding: 'utf8' },
)
  .split('\0')
  .filter((file) => file !== '' && existsSync(join(repoRoot, file)));

const unmatchedGlobs = overrides.flatMap(({ files }) =>
  files
    .filter((glob) => !trackedFiles.some((file) => matchesGlob(file, glob)))
    .map((glob) => `${files.join(', ')}: ${glob}`),
);

describe('every lint override', () => {
  it('matches each glob in its files list to a tracked file', () => {
    expect(unmatchedGlobs).toEqual([]);
  });
});
