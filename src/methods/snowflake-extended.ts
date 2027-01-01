import type { Method } from '../domain/project';

export const snowflakeExtended: Method = {
  name: 'snowflake-extended',
  version: 2,
  rootDefinition: {
    id: 'story',
    label: 'The story',
    facets: [
      {
        id: 'one-sentence-summary',
        label: 'One-sentence summary',
        shortName: 'Sentence',
        guidance: 'Your whole story in one line, under about 25 words.',
      },
      {
        id: 'one-paragraph-summary',
        label: 'One-paragraph summary',
        shortName: 'Paragraph',
        addedLater: true,
        guidance:
          'Your whole story in about five sentences: the setup, three disasters and the ending.',
      },
    ],
    childDefinition: {
      id: 'beat',
      label: 'Beat',
      plural: 'Beats',
      facets: [
        {
          id: 'one-sentence-summary',
          label: 'One-sentence summary',
          guidance: 'What changes in this part of the story, in one sentence.',
        },
        {
          id: 'paragraph',
          label: 'Paragraph',
          long: true,
          guidance: 'Grow the sentence: how it starts, what goes wrong, where it ends.',
        },
        {
          id: 'page',
          label: 'Page',
          long: true,
          guidance: 'Tell this part in full, in about a page.',
        },
      ],
      childDefinition: {
        id: 'scene',
        label: 'Scene',
        plural: 'Scenes',
        facets: [
          {
            id: 'list-line',
            label: 'List line',
            guidance: 'Who the scene follows and what happens, in one line.',
          },
          {
            id: 'narrative',
            label: 'Narrative',
            long: true,
            guidance: 'Optional. Tell the scene in plain words before you write it.',
          },
          {
            id: 'prose',
            label: 'Prose',
            long: true,
            guidance: 'The scene itself, as a reader will read it.',
          },
        ],
      },
    },
  },
};
