import type { FileFacts, FileRule, Finding, Plugin } from '@yearofthedan/warp';

const id = 'dsl-on-the-driver';
export const contract = 'src/test-helpers/drivers/driver.ts';

export const dslOnTheDriver = ({ path, imports }: Pick<FileFacts, 'path' | 'imports'>): Finding[] =>
  path.endsWith('.dsl.ts') && !imports.some((edge) => edge.to === contract)
    ? [
        {
          rule: id,
          key: `${id}:${path}`,
          file: path,
          line: 1,
          value: 1,
          message: `${path} imports nothing from ${contract}. A language file is written once over the driver contract, so its steps run on every driver (docs/standards/testing.md).`,
        },
      ]
    : [];

const rule: FileRule = { id, check: ({ file }) => dslOnTheDriver(file) };

export default { rules: [rule] } satisfies Plugin;
