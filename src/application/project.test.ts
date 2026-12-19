import { describe, expect, it, vi } from 'vite-plus/test';
import { branch, elaborate, newProject, type Project } from '../domain/project';
import { snowflakeExtended } from '../methods/snowflake-extended';
import type { ProjectStore } from '../ports/project-store';
import { aFakeFolder } from '../test-helpers/folders/fake-folder';
import { aFakeTimer } from '../test-helpers/folders/fake-timer';
import { ids } from '../test-helpers/seed/ids';
import { aProject, beat, story } from '../test-helpers/seed/seed';
import { toyMethod } from '../test-helpers/seed/toy-method';
import { openProject, startProject, type OpenProject } from './project';
import type { ProjectFolder, StartedProject } from './projects-folder';

const aFolder: ProjectFolder = { write: async () => '' };
const aStartedProject: StartedProject = { name: 'The Ferryman', folder: aFolder };

const rootName = 'Root';
const names = ['Item 1', 'Item 2'];
const typed = 'a title with "quotes" and a line\nbreak';

const storeOf = (project?: Project): ProjectStore => ({
  load: async () => project,
  save: async () => undefined,
});

const theItem = toyMethod.rootDefinition.childDefinition!;

const twoItems = (): Project =>
  branch(branch(newProject(toyMethod, ids()), 'id-1', theItem, 'id-2'), 'id-1', theItem, 'id-3');

const twoScenesUnderDifferentBeats = async (): Promise<{
  readonly store: ProjectStore & { saved: () => Project | undefined };
  readonly opened: OpenProject;
}> => {
  const store = copyingStore();
  await store.save(aProject(story(beat(), beat())));
  const first = await openProject(snowflakeExtended, store, addedIds());
  const [beat1, beat2] = first.root.children;
  const one = await first.branch(beat1!.id);
  const { project } = await one.project.branch(beat2!.id);
  return { store, opened: project };
};

const copyingStore = (): ProjectStore & { saved: () => Project | undefined } => {
  let kept: Project | undefined;
  return {
    saved: () => kept,
    load: async () => structuredClone(kept),
    save: async (project) => {
      kept = structuredClone(project);
    },
  };
};

const item2Of = (children: readonly { readonly id: string }[]): { readonly id: string } => {
  const item = children[1];
  if (item === undefined) throw new Error('the project has no item 2');
  return item;
};

const addedIds = (): (() => string) => {
  let made = 0;
  return () => `added-${(made += 1)}`;
};

const firstOf = (children: readonly { readonly id: string }[]): { readonly id: string } => {
  const item = children[0];
  if (item === undefined) throw new Error('the project has no first piece');
  return item;
};

describe('opening a project', () => {
  it('lists the root and its children in order, named for what they are, each with an empty first facet', async () => {
    const project = await openProject(toyMethod, storeOf(twoItems()), ids());
    expect(project.root.name).toBe(rootName);
    expect(project.root.children.map(({ name }) => name)).toEqual(names);
    expect(project.root.facets[0]?.text).toBe('');
    expect(project.root.children.map(({ facets }) => facets[0]?.text)).toEqual(['', '']);
  });

  it('reads the text the root holds', async () => {
    const started = elaborate(newProject(toyMethod, ids()), 'id-1', 'note', 'a note');
    const project = await openProject(toyMethod, storeOf(started), ids());
    expect(project.root.facets[0]?.text).toBe('a note');
  });

  it('lists the long facets apart from the ones the card draws', async () => {
    const project = await openProject(toyMethod, storeOf(twoItems()), ids());
    const [item] = project.root.children;
    expect(item?.facets.map(({ id }) => id)).toEqual(['title', 'note']);
    expect(item?.longFacets).toEqual([{ id: 'body', label: 'Body', text: '' }]);
  });

  it('reads one piece of the project as it is now, holding the text typed since', async () => {
    const project = await openProject(toyMethod, storeOf(twoItems()), ids());
    const item2 = item2Of(project.root.children).id;
    await project.elaborate(item2, 'title', typed);

    const read = project.read(item2);

    expect(read.name).toBe('Item 2');
    expect(read.facets.find(({ id }) => id === 'title')?.text).toBe(typed);
    expect(read.longFacets.map(({ id }) => id)).toEqual(['body']);
  });

  it('refuses to read a piece the project does not have', async () => {
    const opened = await openProject(toyMethod, storeOf(twoItems()), ids());

    expect(() => opened.read('id-9')).toThrow('the project has no piece id-9');
  });

  it('mints its own ids when it is opened with no id maker', async () => {
    const one = await openProject(toyMethod, storeOf());
    const other = await openProject(toyMethod, storeOf());

    expect(one.root.id).not.toBe(other.root.id);
  });

  it('saves the text typed into a long facet and reads it back on the next open', async () => {
    const store = copyingStore();
    await store.save(twoItems());
    const first = await openProject(toyMethod, store, ids());
    await first.elaborate(item2Of(first.root.children).id, 'body', typed);

    const reopened = await openProject(toyMethod, store, ids());

    expect(reopened.root.children[1]?.longFacets[0]?.text).toBe(typed);
  });

  it("saves a scene's narrative, line breaks and all, and reads it back on the next open", async () => {
    const store = copyingStore();
    await store.save(aProject(story(beat())));
    const first = await openProject(snowflakeExtended, store, addedIds());
    const { project, added } = await first.branch(firstOf(first.root.children).id);
    await project.elaborate(added, 'narrative', typed);

    const reopened = await openProject(snowflakeExtended, store, ids());

    expect(reopened.root.children[0]?.children[0]?.longFacets).toEqual([
      { id: 'narrative', label: 'Narrative', text: typed },
      { id: 'prose', label: 'Prose', text: '' },
    ]);
  });

  it("saves a scene's prose, line breaks and all, and reads it back on the next open", async () => {
    const store = copyingStore();
    await store.save(aProject(story(beat())));
    const first = await openProject(snowflakeExtended, store, addedIds());
    const { project, added } = await first.branch(firstOf(first.root.children).id);
    await project.elaborate(added, 'prose', typed);

    const reopened = await openProject(snowflakeExtended, store, ids());

    expect(reopened.root.children[0]?.children[0]?.longFacets).toEqual([
      { id: 'narrative', label: 'Narrative', text: '' },
      { id: 'prose', label: 'Prose', text: typed },
    ]);
  });

  it('lists the root first and its children by their order, however the store holds them', async () => {
    const started = twoItems();
    const shuffled = { ...started, pieces: [...started.pieces].reverse() };
    const project = await openProject(toyMethod, storeOf(shuffled), ids());
    expect(project.root.id).toBe('id-1');
    expect(project.root.name).toBe(rootName);
    expect(project.root.children.map(({ id, name }) => [id, name])).toEqual([
      ['id-2', 'Item 1'],
      ['id-3', 'Item 2'],
    ]);
  });

  it('refuses to open where the store cannot read what it holds', async () => {
    const store: ProjectStore = {
      load: async () => {
        throw new Error('holds something that is not a project');
      },
      save: async () => undefined,
    };
    await expect(openProject(toyMethod, store, ids())).rejects.toThrow('is not a project');
  });

  it('saves the text typed into a child under the ids the app mints, leaving the root and the other child alone', async () => {
    const store = copyingStore();
    await store.save(twoItems());
    const project = await openProject(toyMethod, store);
    await project.elaborate(item2Of(project.root.children).id, 'title', typed);
    expect(store.saved()?.pieces.map(({ facets }) => facets['title'] ?? '')).toEqual([
      '',
      '',
      typed,
    ]);
  });

  it('branches under a piece, saving the new piece after the ones already under it', async () => {
    const store = copyingStore();
    await store.save(twoItems());
    const opened = await openProject(toyMethod, store, addedIds());

    const one = await opened.branch('id-2');
    const two = await one.project.branch('id-2');
    const elsewhere = await two.project.branch('id-3');

    expect([one.added, two.added, elsewhere.added]).toEqual(['added-1', 'added-2', 'added-3']);
    expect(store.saved()?.pieces).toEqual([
      { id: 'id-1', definition: 'root', parent: null, order: 0, facets: {}, stem: 'Root' },
      { id: 'id-2', definition: 'item', parent: 'id-1', order: 0, facets: {}, stem: 'Item 1' },
      { id: 'id-3', definition: 'item', parent: 'id-1', order: 1, facets: {}, stem: 'Item 2' },
      { id: 'added-1', definition: 'child', parent: 'id-2', order: 0, facets: {}, stem: 'Child 1' },
      { id: 'added-2', definition: 'child', parent: 'id-2', order: 1, facets: {}, stem: 'Child 2' },
      {
        id: 'added-3',
        definition: 'child',
        parent: 'id-3',
        order: 0,
        facets: {},
        stem: 'Child 1 (2)',
      },
    ]);
  });

  it('lists the new pieces under their own parent, in order, numbered within that parent', async () => {
    const opened = await openProject(toyMethod, storeOf(twoItems()), addedIds());
    const one = await opened.branch('id-2');
    const two = await one.project.branch('id-2');
    const elsewhere = await two.project.branch('id-3');

    expect(two.project.root.children.map(({ name }) => name)).toEqual(names);
    expect(
      two.project.root.children.map(({ children }) => children.map(({ name }) => name)),
    ).toEqual([['Child 1', 'Child 2'], []]);
    expect(elsewhere.project.root.children[1]?.children.map(({ name }) => name)).toEqual([
      'Child 1',
    ]);
    expect(two.project.root.children[0]?.children[0]).toEqual({
      id: 'added-1',
      name: 'Child 1',
      facets: [{ id: 'note', label: 'Note', text: '' }],
      longFacets: [],
      children: [],
    });
    expect(two.project.root.children.map(({ childLabel }) => childLabel)).toEqual([
      'Child',
      'Child',
    ]);
  });

  it("gives a scene under a second beat the next stem free among the project's pieces of its kind", async () => {
    const { store } = await twoScenesUnderDifferentBeats();
    const pieces = store.saved()?.pieces ?? [];
    const scenes = pieces.filter(({ definition }) => definition === 'scene');

    expect(scenes.map(({ stem }) => stem)).toEqual(['Scene 1', 'Scene 1 (2)']);
  });

  it('names a scene for the view by its place under its beat', async () => {
    const { opened } = await twoScenesUnderDifferentBeats();
    const names = opened.root.children.map(({ children }) => children.map(({ name }) => name));

    expect(names).toEqual([['Scene 1'], ['Scene 1']]);
  });

  it("names the root's child and branches the first child under it", async () => {
    const store = copyingStore();
    const opened = await openProject(snowflakeExtended, store, ids());

    expect(opened.root.childLabel).toBe('Beat');

    const { project, added } = await opened.branch('id-1');

    expect(added).toBe('id-2');
    expect(project.root.children.map(({ name }) => name)).toEqual(['Beat 1']);
    expect(project.root.children.map(({ plural }) => plural)).toEqual(['Beats']);
    expect('plural' in project.root).toBe(false);
    expect(store.saved()?.pieces).toEqual([
      { id: 'id-1', definition: 'story', parent: null, order: 0, facets: {}, stem: 'The story' },
      { id: 'id-2', definition: 'beat', parent: 'id-1', order: 0, facets: {}, stem: 'Beat 1' },
    ]);
  });

  it('reads the text back on the next open', async () => {
    const store = copyingStore();
    await store.save(twoItems());
    const first = await openProject(toyMethod, store, ids());
    await first.elaborate(item2Of(first.root.children).id, 'title', typed);

    const reopened = await openProject(toyMethod, store, ids());
    expect(reopened.root.children[1]?.facets[0]?.text).toBe(typed);
  });

  it('opens an untitled project as untitled', async () => {
    expect((await openProject(toyMethod, storeOf(), ids())).title).toBe('');
  });
});

describe('starting a project', () => {
  it('opens it under the title it is given, saving that title in the browser copy', async () => {
    const store = copyingStore();

    const opened = await startProject(toyMethod, store, 'The Ferryman', aStartedProject, ids());

    expect(opened.title).toBe('The Ferryman');
    expect(opened.root.name).toBe(rootName);
    expect(store.saved()?.title).toBe('The Ferryman');
  });

  it('reads the title back on the next open', async () => {
    const store = copyingStore();
    await startProject(toyMethod, store, 'The Ferryman', aStartedProject, ids());

    expect((await openProject(toyMethod, store, ids())).title).toBe('The Ferryman');
  });

  it('keeps the folder it is started with', async () => {
    const opened = await startProject(
      toyMethod,
      copyingStore(),
      'The Ferryman',
      aStartedProject,
      ids(),
    );

    expect(opened.folder).toBe(aFolder);
  });

  it('saves the name of the folder it was started in beside the title', async () => {
    const store = copyingStore();

    await startProject(
      toyMethod,
      store,
      'The Ferryman',
      { name: 'The Ferryman 2', folder: aFolder },
      ids(),
    );

    expect(store.saved()?.folder).toBe('The Ferryman 2');
  });

  it('mints the story’s id when it is started with no id maker', async () => {
    const one = await startProject(
      toyMethod,
      copyingStore(),
      'The Ferryman',
      aStartedProject,
      undefined,
      aFakeTimer(),
    );
    const other = await startProject(
      toyMethod,
      copyingStore(),
      'The Ferryman',
      aStartedProject,
      undefined,
      aFakeTimer(),
    );

    expect(one.root.id).not.toBe(other.root.id);
  });
});

describe('writing the pieces as the writer works', () => {
  it('writes a piece’s file 2 s after the text typed into it, and not before', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const opened = await openProject(toyMethod, storeOf(twoItems()), ids(), folder.folder, timer);
    timer.advance(2000);
    await vi.waitFor(() => expect(folder.writes).toHaveLength(3));

    await opened.elaborate('id-2', 'title', 'Hollis wants more than she has');
    timer.advance(1999);
    await opened.settled();
    expect(folder.writes).toHaveLength(3);

    timer.advance(1);
    await vi.waitFor(() => expect(folder.writes).toHaveLength(4));
    expect(folder.files.get('item/Item 1.md')).toContain('Hollis wants more than she has');
  });

  it('writes the file of a piece added under another, and nothing else', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const opened = await openProject(
      toyMethod,
      storeOf(twoItems()),
      addedIds(),
      folder.folder,
      timer,
    );
    timer.advance(2000);
    await vi.waitFor(() => expect(folder.writes).toHaveLength(3));

    const { added } = await opened.branch('id-2');
    timer.advance(2000);
    await vi.waitFor(() => expect(folder.writes).toHaveLength(4));

    expect(added).toBe('added-1');
    expect(folder.writes[3]?.piece.id).toBe(added);
    expect(folder.files.get('child/Child 1.md')).toContain('## Note');
  });

  it('returns from typing and from adding while a write has not settled', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer, () => Promise.withResolvers<void>().promise);
    const opened = await openProject(
      toyMethod,
      storeOf(twoItems()),
      addedIds(),
      folder.folder,
      timer,
    );
    timer.advance(2000);
    await vi.waitFor(() => expect(folder.writes.length).toBeGreaterThan(0));

    await expect(
      opened.elaborate('id-2', 'title', 'typed while a write hangs'),
    ).resolves.toBeUndefined();
    await expect(opened.branch('id-2')).resolves.toMatchObject({ added: 'added-1' });
  });

  it('reports a piece of a project with no folder as written', async () => {
    const opened = await openProject(toyMethod, storeOf(twoItems()), ids());

    expect(opened.stateOf('id-2')).toBe('written');
  });

  it('settles at once when the project has no folder', async () => {
    const opened = await openProject(toyMethod, storeOf(twoItems()), ids());

    await expect(opened.settled()).resolves.toBeUndefined();
  });

  it('settles the writes the writer has already started', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const opened = await openProject(toyMethod, storeOf(twoItems()), ids(), folder.folder, timer);
    timer.advance(2000);

    await opened.settled();

    expect(folder.writes).toHaveLength(3);
  });

  it('writes every piece of a project opened with a folder, and reports a piece waiting until its file holds it', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const opened = await openProject(
      snowflakeExtended,
      storeOf(aProject(story(beat(), beat()))),
      addedIds(),
      folder.folder,
      timer,
    );

    expect(opened.stateOf('id-1')).toBe('waiting');
    timer.advance(2000);
    await vi.waitFor(() => expect(folder.writes).toHaveLength(3));

    expect([...folder.files.keys()].sort((one, other) => (one < other ? -1 : 1))).toEqual([
      'beat/Beat 1.md',
      'beat/Beat 2.md',
      'story/The story.md',
    ]);
    expect(opened.stateOf('id-1')).toBe('written');
  });

  it('writes a started project’s story into its folder, and saves the digest the file was written with', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const store = copyingStore();
    await startProject(
      snowflakeExtended,
      store,
      'The Ferryman',
      { name: 'The Ferryman', folder: folder.folder },
      ids(),
      timer,
    );
    timer.advance(2000);
    await vi.waitFor(() => expect(folder.writes).toHaveLength(1));

    expect(folder.files.get('story/The story.md')).toBe(
      '---\nid: "id-1"\ndefinition: "story"\nparent: null\norder: 0\n---\n## One-sentence summary\n',
    );
    expect(store.saved()?.pieces[0]?.written).toBe(folder.writes[0]?.gave);
  });
});
