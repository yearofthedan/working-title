import { describe, expect, it } from 'vite-plus/test';
import type { Driver } from '../../../test-helpers/drivers/driver';
import type { SeededProject } from '../../../test-helpers/seed/seed';
import { recording, storyDrawn } from '../test-helpers/recording';
import { graphSteps, seesOn, writerOn } from './graph.dsl';

const driverIn = (tree: readonly string[]): Driver => recording(tree).driver;

describe('the graph DSL', () => {
  it('clicks a piece where it is, without going to it through the path', async () => {
    const { calls, driver, opening } = recording(storyDrawn);
    const click = graphSteps(writerOn(driver, opening), seesOn(driver))[
      'the writer clicks {piece}'
    ]!;

    await click({ piece: 'Scene 1' });

    expect(calls).toEqual(['click heading "Scene 1" in group "Scene 1"']);
  });

  it('switches the story’s card to a facet by the button that names it', async () => {
    const { calls, driver, opening } = recording(storyDrawn);
    const turn = graphSteps(writerOn(driver, opening), seesOn(driver))[
      'the writer switches the story\'s card to "{choice}"'
    ]!;

    await turn({ choice: 'Paragraph' });

    expect(calls).toEqual(['click button "Paragraph" in group "The story"']);
  });
});

describe('putting the focus in a facet', () => {
  it('reaches the field by its label, inside the piece’s card', async () => {
    const { calls, driver, opening } = recording(storyDrawn);

    await writerOn(driver, opening).putsTheFocusInTheFacetOf('beat one', 'List line');

    expect(calls).toEqual(['focus textbox "List line" in group "Beat 1"']);
  });
});

describe('what a graph step returns', () => {
  it('returns the sentence it read, in the card it read it on', async () => {
    const { driver } = recording(storyDrawn);
    const step = graphSteps(
      writerOn(driver, { fresh: async () => {}, reopen: async () => {} }),
      seesOn(driver),
    )['{piece}\'s {facet} on its card reads "{text}"']!;

    expect(await step({ piece: 'The story', facet: 'One-sentence summary', text: '' })).toEqual({
      kind: 'part',
      parts: [
        {
          role: 'textbox',
          name: 'One-sentence summary',
          within: { role: 'group', name: 'The story' },
        },
      ],
    });
  });

  it('refuses a card whose sentence reads something else', async () => {
    const { driver } = recording(storyDrawn);
    const step = graphSteps(
      writerOn(driver, { fresh: async () => {}, reopen: async () => {} }),
      seesOn(driver),
    )['{piece}\'s {facet} on its card reads "{text}"']!;

    await expect(
      step({ piece: 'The story', facet: 'One-sentence summary', text: 'Something else' }),
    ).rejects.toThrow(
      'The story\'s One-sentence summary on its card reads "", not "Something else"',
    );
  });

  const theStoryAsking = [
    '- main:',
    '  - group "The story":',
    '    - paragraph: Your whole story in one line.',
    '  - group "Beat 1":',
    '    - paragraph: What changes in this beat.',
  ];

  const theStorysCardReads = (text: string) => {
    const driver = driverIn(theStoryAsking);
    const { opening } = recording(theStoryAsking);
    return graphSteps(writerOn(driver, opening), seesOn(driver))[
      'the story\'s card reads "{text}"'
    ]!({ text });
  };

  it('returns the paragraph it read on the story’s card', async () => {
    expect(await theStorysCardReads('Your whole story in one line.')).toEqual({
      kind: 'part',
      parts: [{ role: 'paragraph', within: { role: 'group', name: 'The story' } }],
    });
  });

  it.each(['Your whole story', 'What changes in this beat.'])(
    'refuses "%s" where the story’s card reads something else',
    async (text) => {
      await expect(theStorysCardReads(text)).rejects.toThrow(
        `The story's card reads "Your whole story in one line.", not "${text}"`,
      );
    },
  );

  it('returns the card it checked for the facet it shows, and refuses a card that shows another', async () => {
    const { driver, opening } = recording([
      '- main:',
      '  - group "The story":',
      '    - textbox "One-sentence summary"',
    ]);
    const step = graphSteps(writerOn(driver, opening), seesOn(driver))[
      "the story's card shows its {facet}"
    ]!;

    expect(await step({ facet: 'one-sentence summary' })).toEqual({
      kind: 'part',
      parts: [{ role: 'group', name: 'The story' }],
    });
    await expect(step({ facet: 'one-paragraph summary' })).rejects.toThrow(
      "the facets The story's card shows are one-sentence summary, not one-paragraph summary",
    );
  });

  it('returns the part that holds focus, telling the runner to mark it', async () => {
    const { driver } = recording(storyDrawn);
    const sees = seesOn({ ...driver, focusIs: async () => true });

    expect(await sees.focusIsOnTheName('Beat 4')).toEqual({
      kind: 'part',
      parts: [{ role: 'group', name: 'Beat 4' }],
      focus: true,
    });
    expect(await sees.focusIsIn('Beat 4', 'One-sentence summary')).toEqual({
      kind: 'part',
      parts: [{ role: 'group', name: 'Beat 4' }],
      focus: true,
    });
  });

  const theWorld = [
    '- main:',
    '  - toolbar "The story":',
    '    - group "The story":',
    '  - toolbar "Beats under The story":',
    '    - group "Beat 1":',
    '    - group "Beat 2" [current]:',
    '  - toolbar "Scenes under Beat 2":',
    '    - group "Scene 1":',
  ];

  const theBeatDrawn = ['- main:', '  - toolbar "Beats under The story":', '    - group "Beat 4":'];

  const theBeatCurrent = [
    '- main:',
    '  - toolbar "Beats under The story":',
    '    - group "Beat 4" [current]:',
  ];

  const threeScenesInOneRow = [
    '- main:',
    '  - toolbar "Scenes under Beat 2":',
    '    - group "Scene 1" [current]:',
    '    - group "Scene 2":',
    '    - group "Scene 3":',
  ];

  it('returns the card it checked as current, and not the row it shares', async () => {
    expect(await seesOn(driverIn(theWorld)).currentIs('Beat 2')).toEqual({
      kind: 'part',
      parts: [{ role: 'group', name: 'Beat 2' }],
    });
  });

  it("returns the parent's card where it checked the piece above", async () => {
    expect(await seesOn(driverIn(theWorld)).currentIs('Beat 2', { above: 'The story' })).toEqual({
      kind: 'part',
      parts: [
        { role: 'group', name: 'Beat 2' },
        { role: 'group', name: 'The story' },
      ],
    });
  });

  it('returns the row of the pieces under it, and not the row it shares with its siblings', async () => {
    expect(await seesOn(driverIn(theWorld)).currentIs('Beat 2', { under: ['Scene 1'] })).toEqual({
      kind: 'part',
      parts: [
        { role: 'group', name: 'Beat 2' },
        { role: 'toolbar', name: 'Scenes under Beat 2' },
      ],
    });
  });

  it('returns the row of the pieces beside it', async () => {
    expect(await seesOn(driverIn(theWorld)).currentIs('Beat 2', { beside: ['Beat 1'] })).toEqual({
      kind: 'part',
      parts: [
        { role: 'group', name: 'Beat 2' },
        { role: 'toolbar', name: 'Beats under The story' },
      ],
    });
  });

  it('reports a row once where it checked two pieces drawn in it', async () => {
    expect(
      await seesOn(driverIn(threeScenesInOneRow)).currentIs('Scene 1', {
        beside: ['Scene 2', 'Scene 3'],
      }),
    ).toEqual({
      kind: 'part',
      parts: [
        { role: 'group', name: 'Scene 1' },
        { role: 'toolbar', name: 'Scenes under Beat 2' },
      ],
    });
  });

  it('refuses a piece above that is drawn in the current piece’s row', async () => {
    await expect(
      seesOn(driverIn(theWorld)).currentIs('Beat 2', { above: 'Beat 1' }),
    ).rejects.toThrow('Beat 1 is not on the graph above the current piece');
  });

  it('refuses a piece above that is drawn after the current piece', async () => {
    await expect(
      seesOn(driverIn(theWorld)).currentIs('Beat 2', { above: 'Scene 1' }),
    ).rejects.toThrow('Scene 1 is not on the graph above the current piece');
  });

  it('refuses a piece under that is drawn in the current piece’s row', async () => {
    await expect(
      seesOn(driverIn(threeScenesInOneRow)).currentIs('Scene 1', { under: ['Scene 2'] }),
    ).rejects.toThrow('the pieces under the current piece are none, not Scene 2');
  });

  it('refuses a piece under that is drawn before the current piece', async () => {
    await expect(
      seesOn(driverIn(theWorld)).currentIs('Beat 2', { under: ['The story'] }),
    ).rejects.toThrow('the pieces under the current piece are Scene 1, not The story');
  });

  it('refuses a piece beside that is drawn in another row', async () => {
    await expect(
      seesOn(driverIn(theWorld)).currentIs('Beat 2', { beside: ['The story'] }),
    ).rejects.toThrow('the pieces beside the current piece are Beat 1, not The story');
  });

  it('returns the card that is current and holds focus, telling the runner to mark it', async () => {
    const sees = seesOn({ ...driverIn(theBeatCurrent), focusIs: async () => true });

    expect(await sees.becomesCurrentAndHasFocus('Beat 4')).toEqual({
      kind: 'part',
      parts: [{ role: 'group', name: 'Beat 4' }],
      focus: true,
    });
  });

  it('returns the card of a piece that is neither current nor holding focus', async () => {
    const sees = seesOn({ ...driverIn(theBeatDrawn), focusIs: async () => false });

    expect(await sees.isNoLongerCurrentAndHasNoFocus('Beat 4')).toEqual({
      kind: 'part',
      parts: [{ role: 'group', name: 'Beat 4' }],
      focus: true,
    });
  });

  it('refuses a piece that is not current, or whose card does not hold focus', async () => {
    await expect(
      seesOn({ ...driverIn(theBeatDrawn), focusIs: async () => true }).becomesCurrentAndHasFocus(
        'Beat 4',
      ),
    ).rejects.toThrow('the current piece is nothing, not Beat 4');

    await expect(
      seesOn({ ...driverIn(theBeatCurrent), focusIs: async () => false }).becomesCurrentAndHasFocus(
        'Beat 4',
      ),
    ).rejects.toThrow("the focus is not on Beat 4's card");
  });

  it('refuses a piece that is still current, or still holding focus', async () => {
    await expect(
      seesOn({
        ...driverIn(theBeatCurrent),
        focusIs: async () => false,
      }).isNoLongerCurrentAndHasNoFocus('Beat 4'),
    ).rejects.toThrow('Beat 4 is still the current piece');

    await expect(
      seesOn({
        ...driverIn(theBeatDrawn),
        focusIs: async () => true,
      }).isNoLongerCurrentAndHasNoFocus('Beat 4'),
    ).rejects.toThrow("the focus is still on Beat 4's card");
  });

  it('returns the piece it checked is no longer current', async () => {
    expect(await seesOn(driverIn(theBeatDrawn)).isNoLongerCurrent('Beat 4')).toEqual({
      kind: 'part',
      parts: [{ role: 'group', name: 'Beat 4' }],
    });
  });

  it('refuses a piece that is still current', async () => {
    await expect(seesOn(driverIn(theBeatCurrent)).isNoLongerCurrent('Beat 4')).rejects.toThrow(
      'Beat 4 is still the current piece',
    );
  });

  it('refuses a piece the graph does not draw, which is what a hidden piece reads as', async () => {
    await expect(
      seesOn(driverIn(['- main:', '  - toolbar "The story":'])).isNoLongerCurrent('Beat 4'),
    ).rejects.toThrow('Beat 4 is not on the graph');
  });

  it('returns the card it checked as holding the current piece', async () => {
    expect(await seesOn(driverIn(theBeatCurrent)).currentIs('Beat 4')).toEqual({
      kind: 'part',
      parts: [{ role: 'group', name: 'Beat 4' }],
    });
  });
});

describe('what only the app can play', () => {
  it.each(['one-sentence summary under beat 2', 'paragraph beside the graph'])(
    'refuses to type into "%s"',
    async (facet) => {
      const { calls, driver, opening } = recording(storyDrawn);
      const writer = writerOn(driver, opening);

      await expect(writer.types('Maren rows out', { piece: 'Beat 2', facet })).rejects.toThrow(
        `types needs the app's path or panel for "${facet}"`,
      );
      expect(calls).toEqual([]);
    },
  );
});

const shapeOf = (project: SeededProject): readonly string[] =>
  project.pieces.map((piece) => {
    const parent = project.pieces.findIndex((other) => other.id === piece.parent);
    return `${piece.definition} ${piece.order} ${piece.parent === null ? 'root' : parent}`;
  });

const twoBeats = ['story 0 root', 'beat 0 0', 'beat 1 0'];
const aBeatWithTwoScenes = ['story 0 root', 'beat 0 0', 'scene 0 1', 'scene 1 1'];

describe('a seeded Given', () => {
  const played = async (
    phrase: string,
    vars: Record<string, string> = {},
  ): Promise<{ calls: readonly string[]; worlds: readonly (readonly string[])[] }> => {
    const { calls, driver, opening, startFrom, started } = recording(storyDrawn);
    const step = graphSteps(writerOn(driver, opening, startFrom), seesOn(driver))[phrase]!;

    await step(vars);

    return { calls, worlds: started.map(shapeOf) };
  };

  it('starts from the first beat, with two scenes under it', async () => {
    for (const beat of ['beat one', 'beat 1']) {
      expect(await played('a project with two scenes under {beat}', { beat })).toEqual({
        calls: [],
        worlds: [aBeatWithTwoScenes],
      });
    }
  });

  it('refuses a beat a project has none of', async () => {
    await expect(
      played('a project with two scenes under {beat}', { beat: 'beat nine' }),
    ).rejects.toThrow('a project has no beat nine');
  });

  it('starts from two beats and makes the first current', async () => {
    expect(await played('two beats, the first current with tab focus')).toEqual({
      calls: ['click heading "Beat 1" in group "Beat 1"'],
      worlds: [twoBeats],
    });
  });

  it('starts from a beat with two scenes and makes the beat current', async () => {
    const clicks = ['click heading "Beat 1" in group "Beat 1"'];
    for (const phrase of [
      'a current beat with two scenes',
      'a beat with two scenes, the beat current',
    ]) {
      expect(await played(phrase)).toEqual({ calls: clicks, worlds: [aBeatWithTwoScenes] });
    }
  });

  it('refuses when the writer was given no way to start from a seeded project', async () => {
    const { driver, opening } = recording(storyDrawn);
    const step = graphSteps(writerOn(driver, opening), seesOn(driver))[
      'two beats, the first current with tab focus'
    ]!;

    await expect(step({})).rejects.toThrow(
      'Only the page tier starts a scenario from a seeded world',
    );
  });
});
