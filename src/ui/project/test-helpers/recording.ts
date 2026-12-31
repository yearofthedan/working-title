import { parsing } from '../../../test-helpers/drivers/aria-tree';
import type { Driver, Opening } from '../../../test-helpers/drivers/driver';
import type { SeededProject } from '../../../test-helpers/seed/seed';

export const storyDrawn = [
  '- main:',
  '  - group "The story":',
  '    - heading "The story" [level=2]',
  '  - group "Beat 4":',
  '    - heading "Beat 4" [level=3]',
];

export const recording = (tree: readonly string[]) => {
  const calls: string[] = [];
  const started: SeededProject[] = [];
  const drawn = parsing(tree);
  const driver: Driver = {
    press: async (key) => {
      calls.push(`press ${key}`);
    },
    click: async (role, name, within) => {
      const root = within === undefined ? '' : ` in ${within.role} "${within.name}"`;
      calls.push(`click ${role} "${name}"${root}`);
    },
    focus: async (role, name, within) => {
      const root = within === undefined ? '' : ` in ${within.role} "${within.name}"`;
      calls.push(`focus ${role} "${name}"${root}`);
    },
    hover: async (role, name, within) => {
      const root = within === undefined ? '' : ` in ${within.role} "${within.name}"`;
      calls.push(`hover ${role} "${name}"${root}`);
    },
    scrollToTheEnd: async (role, name, within) => {
      const root = within === undefined ? '' : ` in ${within.role} "${within.name}"`;
      calls.push(`scrollToTheEnd ${role} "${name}"${root}`);
    },
    scrollSideways: async (role, name, dx, within) => {
      const root = within === undefined ? '' : ` in ${within.role} "${within.name}"`;
      calls.push(`scrollSideways ${role} "${name}"${root} by ${dx}`);
    },
    drag: async (from, onto) => {
      const root = from.within === undefined ? '' : ` in ${from.within.role} "${from.within.name}"`;
      calls.push(`drag ${from.role} "${from.name}"${root} onto ${onto.role} "${onto.name}"`);
    },
    rightPress: async (on, releasedOver) => {
      const root = on.within === undefined ? '' : ` in ${on.within.role} "${on.within.name}"`;
      calls.push(
        `rightPress ${on.role} "${on.name}"${root} released over ${releasedOver.role} "${releasedOver.name}"`,
      );
    },
    type: async (_text, label, within) => {
      calls.push(within === undefined ? `type ${label}` : `type ${label} in "${within.name}"`);
    },
    clickAway: async () => {
      calls.push('clickAway');
    },
    value: async (label, within) => {
      calls.push(`value ${label} in "${within.name}"`);
      return '';
    },
    focusIs: async (role, name, within) => {
      const root = within === undefined ? '' : ` in ${within.role} "${within.name}"`;
      calls.push(`focusIs ${role} "${name}"${root}`);
      return false;
    },
    tree: async () => drawn,
  };
  const opening: Opening = {
    fresh: async () => {
      calls.push('fresh');
    },
    reopen: async () => {
      calls.push('reopen');
    },
  };
  const startFrom = async (project: SeededProject): Promise<void> => {
    started.push(project);
  };
  return { calls, driver, opening, startFrom, started };
};
