import { findsByElement } from './find-elements';
import type { Override } from './override';

export const componentTestRefusals = [
  'querySelector',
  'querySelectorAll',
  'style',
  ...findsByElement,
];

const theComponentHasAPageObject =
  'Reach the component’s markup through its *.page-object.ts beside its *.dom.ts, or stage the page in src/test-helpers/staging/staging.ts (docs/standards/testing.md).';
const actsThroughTheWriter =
  'Act through the writer its DSL gives you, never userEvent (docs/standards/testing.md).';

export const testThroughTheirOwner: Override[] = [
  {
    files: ['src/**/*.component.test.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        ...componentTestRefusals.map((property) => ({
          property,
          message: theComponentHasAPageObject,
        })),
        { object: 'browser', property: 'userEvent', message: actsThroughTheWriter },
      ],
      'no-restricted-globals': ['error', { name: 'document', message: theComponentHasAPageObject }],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'vite-plus/test/browser',
              importNames: ['userEvent'],
              message: actsThroughTheWriter,
            },
          ],
        },
      ],
    },
  },
];
