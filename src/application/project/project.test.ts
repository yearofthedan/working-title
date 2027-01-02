import { describe, expect, it, vi } from 'vite-plus/test';
import { branch, elaborate, newProject, type Method, type Project } from '../../domain/project';
import { snowflakeExtended } from '../../methods/snowflake-extended';
import type { ProjectStore } from '../../ports/project-store';
import { aFakeFolder, type FakeFolder } from '../../test-helpers/folders/fake-folder';
import { aFakeTimer, type FakeTimer } from '../../test-helpers/folders/fake-timer';
import { ids } from '../../test-helpers/seed/ids';
import { aProject, beat, inMemory, story } from '../../test-helpers/seed/seed';
import { toyMethod } from '../../test-helpers/seed/toy-method';
import { pieceFileText } from '../../ports/piece-file';
import {
  openFromItsFolder,
  openProject,
  openTheBrowsersCopy,
  openTheShownProject,
  startProject,
  type OpenProject,
  type TheBrowsersCopy,
} from './project';
import type { ProjectFolder, StartedProject } from '../../ports/projects-folder';
import type { HeldProject } from '../restore/restore';

type ProjectFolders = Parameters<TheBrowsersCopy['connect']>[0];

const aFolder: ProjectFolder = {
  write: async () => '',
  read: async () => undefined,
  keepCopy: async () => '',
};
const aStartedProject: StartedProject = { name: 'The Ferryman', folder: aFolder };

const rootName = 'Root';
const names = ['Item 1', 'Item 2'];
const typed = 'a title with "quotes" and a line\nbreak';

const storeOf = (project?: Project): ProjectStore => ({
  ...inMemory(),
  load: async () => project,
  save: async () => undefined,
});

const openingTheKept = async (
  method: Method,
  store: ProjectStore,
  newId?: () => string,
  folder?: ProjectFolder,
  timer?: FakeTimer,
): Promise<OpenProject> => {
  const kept = (await store.load()) ?? newProject(method, newId ?? ids());
  return openProject(method, store, kept, newId, folder, timer);
};

const theItem = toyMethod.rootDefinition.childDefinition!;

const twoItems = (): Project =>
  branch(branch(newProject(toyMethod, ids()), 'id-1', theItem, 'id-2'), 'id-1', theItem, 'id-3');

const twoScenesUnderDifferentBeats = async (): Promise<{
  readonly store: ProjectStore & { saved: () => Project | undefined };
  readonly opened: OpenProject;
}> => {
  const store = copyingStore();
  await store.save(aProject(story(beat(), beat())));
  const first = await openingTheKept(snowflakeExtended, store, addedIds());
  const [beat1, beat2] = first.root.children;
  const one = await first.branch(beat1!.id);
  const { project } = await one.project.branch(beat2!.id);
  return { store, opened: project };
};

type CopyingStore = ProjectStore & {
  saved: () => Project | undefined;
  saveCount: () => number;
  refuse(): void;
};

const copyingStore = (): CopyingStore => {
  let kept: Project | undefined;
  let refuses = false;
  let saves = 0;
  return {
    ...inMemory(),
    saved: () => structuredClone(kept),
    saveCount: () => saves,
    refuse: () => {
      refuses = true;
    },
    load: async () => structuredClone(kept),
    save: async (project) => {
      if (refuses) throw new Error('the store would not save');
      saves += 1;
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
    const project = await openingTheKept(toyMethod, storeOf(twoItems()), ids());
    expect(project.root.name).toBe(rootName);
    expect(project.root.children.map(({ name }) => name)).toEqual(names);
    expect(project.root.facets[0]?.text).toBe('');
    expect(project.root.children.map(({ facets }) => facets[0]?.text)).toEqual(['', '']);
  });

  it('reads the text the root holds', async () => {
    const started = elaborate(newProject(toyMethod, ids()), 'id-1', 'note', 'a note');
    const project = await openingTheKept(toyMethod, storeOf(started), ids());
    expect(project.root.facets[0]?.text).toBe('a note');
  });

  it('numbers each piece but the story, from the words its name is built from', async () => {
    const opened = await openingTheKept(toyMethod, storeOf(twoItems()), ids());

    expect(opened.root.children.map(({ numbered }) => numbered)).toEqual([
      { label: 'Item', number: 1 },
      { label: 'Item', number: 2 },
    ]);
    expect('numbered' in opened.root).toBe(false);
  });

  it('lists the long facets apart from the ones the card draws', async () => {
    const project = await openingTheKept(toyMethod, storeOf(twoItems()), ids());
    const [item] = project.root.children;
    expect(item?.facets.map(({ id }) => id)).toEqual(['title', 'note']);
    expect(item?.longFacets).toEqual([{ id: 'body', label: 'Body', text: '' }]);
  });

  it('lists what a facet asks for, on the card and in the panel, and nothing for a facet whose definition does not say', async () => {
    const guided: Method = {
      ...toyMethod,
      rootDefinition: {
        id: 'root',
        label: 'Root',
        facets: [
          { id: 'note', label: 'Note', guidance: 'Say it in a line.' },
          { id: 'title', label: 'Title' },
          { id: 'body', label: 'Body', long: true, guidance: 'Say it in a page.' },
          { id: 'rest', label: 'Rest', long: true },
        ],
      },
    };

    const project = await openingTheKept(guided, storeOf(), ids());

    expect(project.root.facets).toStrictEqual([
      { id: 'note', label: 'Note', text: '', guidance: 'Say it in a line.' },
      { id: 'title', label: 'Title', text: '' },
    ]);
    expect(project.root.longFacets).toStrictEqual([
      { id: 'body', label: 'Body', text: '', guidance: 'Say it in a page.' },
      { id: 'rest', label: 'Rest', text: '' },
    ]);
  });

  it('lists the short name a facet goes by, and none for a facet whose definition gives none', async () => {
    const named: Method = {
      ...toyMethod,
      rootDefinition: {
        id: 'root',
        label: 'Root',
        facets: [
          { id: 'note', label: 'Whole note', shortName: 'Note' },
          { id: 'title', label: 'Title' },
          { id: 'body', label: 'Whole body', shortName: 'Body', long: true },
        ],
      },
    };

    const project = await openingTheKept(named, storeOf(), ids());

    expect(project.root.facets).toStrictEqual([
      { id: 'note', label: 'Whole note', text: '', shortName: 'Note' },
      { id: 'title', label: 'Title', text: '' },
    ]);
    expect(project.root.longFacets).toStrictEqual([
      { id: 'body', label: 'Whole body', text: '', shortName: 'Body' },
    ]);
  });

  it('reads one piece of the project as it is now, holding the text typed since', async () => {
    const project = await openingTheKept(toyMethod, storeOf(twoItems()), ids());
    const item2 = item2Of(project.root.children).id;
    await project.elaborate(item2, 'title', typed);

    const read = project.read(item2);

    expect(read.name).toBe('Item 2');
    expect(read.facets.find(({ id }) => id === 'title')?.text).toBe(typed);
    expect(read.longFacets.map(({ id }) => id)).toEqual(['body']);
  });

  it('refuses to read a piece the project does not have', async () => {
    const opened = await openingTheKept(toyMethod, storeOf(twoItems()), ids());

    expect(() => opened.read('id-9')).toThrow('the project has no piece id-9');
  });

  it('mints its own ids for the pieces added when it is opened with no id maker', async () => {
    const opened = await openingTheKept(toyMethod, storeOf(twoItems()));

    const one = await opened.branch('id-1');
    const other = await opened.branch('id-1');

    expect(one.added).not.toBe(other.added);
  });

  it('saves the text typed into a long facet and reads it back on the next open', async () => {
    const store = copyingStore();
    await store.save(twoItems());
    const first = await openingTheKept(toyMethod, store, ids());
    await first.elaborate(item2Of(first.root.children).id, 'body', typed);

    const reopened = await openingTheKept(toyMethod, store, ids());

    expect(reopened.root.children[1]?.longFacets[0]?.text).toBe(typed);
  });

  it("saves a scene's narrative, line breaks and all, and reads it back on the next open", async () => {
    const store = copyingStore();
    await store.save(aProject(story(beat())));
    const first = await openingTheKept(snowflakeExtended, store, addedIds());
    const { project, added } = await first.branch(firstOf(first.root.children).id);
    await project.elaborate(added, 'narrative', typed);

    const reopened = await openingTheKept(snowflakeExtended, store, ids());

    const [narrative, prose] = reopened.root.children[0]!.children[0]!.longFacets;
    expect(narrative).toMatchObject({ id: 'narrative', label: 'Narrative', text: typed });
    expect(prose).toMatchObject({ id: 'prose', label: 'Prose', text: '' });
  });

  it("saves a scene's prose, line breaks and all, and reads it back on the next open", async () => {
    const store = copyingStore();
    await store.save(aProject(story(beat())));
    const first = await openingTheKept(snowflakeExtended, store, addedIds());
    const { project, added } = await first.branch(firstOf(first.root.children).id);
    await project.elaborate(added, 'prose', typed);

    const reopened = await openingTheKept(snowflakeExtended, store, ids());

    const [narrative, prose] = reopened.root.children[0]!.children[0]!.longFacets;
    expect(narrative).toMatchObject({ id: 'narrative', label: 'Narrative', text: '' });
    expect(prose).toMatchObject({ id: 'prose', label: 'Prose', text: typed });
  });

  it('lists the root first and its children by their order, however the store holds them', async () => {
    const started = twoItems();
    const shuffled = { ...started, pieces: [...started.pieces].reverse() };
    const project = await openingTheKept(toyMethod, storeOf(shuffled), ids());
    expect(project.root.id).toBe('id-1');
    expect(project.root.name).toBe(rootName);
    expect(project.root.children.map(({ id, name }) => [id, name])).toEqual([
      ['id-2', 'Item 1'],
      ['id-3', 'Item 2'],
    ]);
  });

  it('saves the text typed into a child under the ids the app mints, leaving the root and the other child alone', async () => {
    const store = copyingStore();
    await store.save(twoItems());
    const project = await openingTheKept(toyMethod, store);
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
    const opened = await openingTheKept(toyMethod, store, addedIds());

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
    const opened = await openingTheKept(toyMethod, storeOf(twoItems()), addedIds());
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
      numbered: { label: 'Child', number: 1 },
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
    const opened = await openingTheKept(snowflakeExtended, store, ids());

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
    const first = await openingTheKept(toyMethod, store, ids());
    await first.elaborate(item2Of(first.root.children).id, 'title', typed);

    const reopened = await openingTheKept(toyMethod, store, ids());
    expect(reopened.root.children[1]?.facets[0]?.text).toBe(typed);
  });

  it('opens an untitled project as untitled', async () => {
    expect((await openingTheKept(toyMethod, storeOf(), ids())).title).toBe('');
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

    expect((await openingTheKept(toyMethod, store, ids())).title).toBe('The Ferryman');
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

  it('is on screen in the browser, over the project started before it', async () => {
    const store = inMemory();
    await startProject(toyMethod, store, 'The Ferryman', aStartedProject, ids());

    await startProject(toyMethod, store, 'Salt Road', { name: 'Salt Road', folder: aFolder });

    expect((await store.load())?.title).toBe('Salt Road');
    expect(await store.copies()).toEqual([
      { title: 'The Ferryman', name: 'The Ferryman' },
      { title: 'Salt Road', name: 'Salt Road' },
    ]);
  });

  it('gives the name of the folder it was started in', async () => {
    const opened = await startProject(
      toyMethod,
      copyingStore(),
      'Salt Year',
      aStartedProject,
      ids(),
      aFakeTimer(),
    );

    expect(opened.folderName).toBe('The Ferryman');
  });

  it('gives no folder name for a project kept without one', async () => {
    const opened = await openingTheKept(toyMethod, storeOf(twoItems()), ids());

    expect(opened.folderName).toBe('');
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
    const opened = await openingTheKept(
      toyMethod,
      storeOf(twoItems()),
      ids(),
      folder.folder,
      timer,
    );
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
    const opened = await openingTheKept(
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
    const opened = await openingTheKept(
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
    const opened = await openingTheKept(toyMethod, storeOf(twoItems()), ids());

    expect(opened.stateOf('id-2')).toBe('written');
  });

  it('settles at once when the project has no folder', async () => {
    const opened = await openingTheKept(toyMethod, storeOf(twoItems()), ids());

    await expect(opened.settled()).resolves.toBeUndefined();
  });

  it('reports no changed piece in a project with no folder', async () => {
    const opened = await openingTheKept(toyMethod, storeOf(twoItems()), ids());

    expect(opened.changes()).toEqual([]);
  });

  it('gives nothing to settle in a project with no folder', async () => {
    const opened = await openingTheKept(toyMethod, storeOf(twoItems()), ids());

    expect(await opened.keepMine('id-2', 'from the folder')).toBeUndefined();
  });

  it('lets a project with no folder watch for changes and stop', async () => {
    const opened = await openingTheKept(toyMethod, storeOf(twoItems()), ids());

    const stop = opened.watchChanges(() => undefined);

    expect(typeof stop).toBe('function');
  });

  it('settles the writes the writer has already started', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const opened = await openingTheKept(
      toyMethod,
      storeOf(twoItems()),
      ids(),
      folder.folder,
      timer,
    );
    timer.advance(2000);

    await opened.settled();

    expect(folder.writes).toHaveLength(3);
  });

  it('writes every piece of a project opened with a folder, and reports a piece waiting until its file holds it', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const opened = await openingTheKept(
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
      '---\nid: "id-1"\ndefinition: "story"\nparent: null\norder: 0\n---\n## One-sentence summary\n## One-paragraph summary\n',
    );
    expect(store.saved()?.pieces[0]?.written).toBe(folder.writes[0]?.gave);
  });
});

describe('connecting a folder to an open project', () => {
  it('writes every piece into it, holding what was typed before it was connected', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const opened = await openingTheKept(toyMethod, storeOf(twoItems()), ids(), undefined, timer);
    await opened.elaborate('id-2', 'title', 'typed while the folder was away');

    opened.connect(folder.folder);
    timer.advance(2000);
    await vi.waitFor(() => expect(folder.writes).toHaveLength(3));

    expect(folder.files.get('item/Item 1.md')).toContain('typed while the folder was away');
    expect(opened.folder).toBe(folder.folder);
  });

  it('writes into the second folder in place of the first once reconnected', async () => {
    const timer = aFakeTimer();
    const first = aFakeFolder(timer);
    const second = aFakeFolder(timer);
    const opened = await openingTheKept(toyMethod, storeOf(twoItems()), ids(), first.folder, timer);

    opened.reconnect(second.folder);
    timer.advance(2000);
    await vi.waitFor(() => expect(second.writes).toHaveLength(3));

    expect(first.writes).toEqual([]);
    expect(opened.folder).toBe(second.folder);
  });

  it('tells whoever watches that a write failed', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer, () => Promise.reject(new Error('the folder is gone')));
    const opened = await openingTheKept(
      toyMethod,
      storeOf(twoItems()),
      ids(),
      folder.folder,
      timer,
    );
    const told = vi.fn();
    opened.watchWrites({ failed: told, wroteAgain: () => undefined });

    timer.advance(2000);

    await vi.waitFor(() => expect(told).toHaveBeenCalled());
  });

  it('tells whoever watches once a write that failed has gone through', async () => {
    const timer = aFakeTimer();
    let gone = true;
    const folder = aFakeFolder(timer, () =>
      gone ? Promise.reject(new Error('the folder is gone')) : undefined,
    );
    const opened = await openingTheKept(
      toyMethod,
      storeOf(twoItems()),
      ids(),
      folder.folder,
      timer,
    );
    const failed = vi.fn();
    const wroteAgain = vi.fn();
    opened.watchWrites({ failed, wroteAgain });
    timer.advance(2000);
    await vi.waitFor(() => expect(failed).toHaveBeenCalled());
    expect(wroteAgain).not.toHaveBeenCalled();

    gone = false;
    timer.advance(2000);

    await vi.waitFor(() => expect(wroteAgain).toHaveBeenCalledTimes(3));
    await opened.elaborate('id-2', 'title', 'typed once it was back');
    timer.advance(2000);
    await opened.settled();

    expect(wroteAgain).toHaveBeenCalledTimes(3);
  });

  it('connects nothing once the writer has left', async () => {
    const timer = aFakeTimer();
    const later = aFakeFolder(timer);
    const opened = await openingTheKept(toyMethod, storeOf(twoItems()), ids(), undefined, timer);
    await opened.leave();

    opened.reconnect(later.folder);

    expect(opened.folder).toBeUndefined();
  });

  it('writes every piece into the folder found on a retry, where none was found before', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const opened = await openingTheKept(toyMethod, storeOf(twoItems()), ids(), undefined, timer);

    opened.reconnect(folder.folder);
    timer.advance(2000);
    await vi.waitFor(() => expect(folder.writes).toHaveLength(3));

    expect(opened.folder).toBe(folder.folder);
  });

  it('keeps its folder, and tells no one of a change, where it is reconnected after the writer has left', async () => {
    const timer = aFakeTimer();
    const first = aFakeFolder(timer);
    const later = aFakeFolder(timer);
    const opened = await openingTheKept(toyMethod, storeOf(twoItems()), ids(), first.folder, timer);
    const told = vi.fn();
    opened.watchChanges(told);
    await opened.leave();

    opened.reconnect(later.folder);

    expect(opened.folder).toBe(first.folder);
    expect(told).not.toHaveBeenCalled();
  });

  it('keeps writing into the first folder where a second is connected', async () => {
    const timer = aFakeTimer();
    const first = aFakeFolder(timer);
    const second = aFakeFolder(timer);
    const opened = await openingTheKept(toyMethod, storeOf(twoItems()), ids(), first.folder, timer);

    opened.connect(second.folder);
    timer.advance(2000);
    await vi.waitFor(() => expect(first.writes).toHaveLength(3));

    expect(second.writes).toEqual([]);
    expect(opened.folder).toBe(first.folder);
  });
});

describe('a piece’s file changed outside the app', () => {
  const theFileKey = 'item/Item 1.md';
  const theFolderCopy = 'item/Item 1 (from the folder).md';
  const theWorkingTitleCopy = 'item/Item 1 (from working-title).md';

  interface World {
    readonly store: CopyingStore;
    readonly folder: FakeFolder;
    readonly timer: FakeTimer;
    readonly opened: OpenProject;
  }

  const keepMine = (opened: OpenProject): Promise<string | undefined> =>
    opened.keepMine('id-2', 'from the folder');
  const useTheFile = (opened: OpenProject): Promise<string | undefined> =>
    opened.useTheFiles('id-2', 'from working-title');

  const theFileOf = (folder: FakeFolder): string => {
    const text = folder.files.get(theFileKey);
    if (text === undefined) throw new Error('the piece was not written');
    return text;
  };

  const writtenByTheApp = async (
    folder: FakeFolder,
    timer: FakeTimer,
    store: CopyingStore,
  ): Promise<void> => {
    await store.save(elaborate(twoItems(), 'id-2', 'title', 'the app wrote this'));
    const opened = await openingTheKept(toyMethod, store, ids(), folder.folder, timer);
    timer.advance(2000);
    await opened.settled();
  };

  const withOneByteNotUtf8 = (text: string): Uint8Array<ArrayBuffer> => {
    const bytes = new TextEncoder().encode(text);
    bytes[text.indexOf('the app wrote this')] = 0xe9;
    return bytes;
  };

  const aStoreHoldingItsNextSave = (): {
    readonly store: CopyingStore;
    readonly hold: () => void;
    readonly saving: Promise<void>;
    readonly release: () => void;
    readonly failTheNextSave: () => void;
  } => {
    const inner = copyingStore();
    let holding = false;
    let failsOnce = false;
    const atTheSave = Promise.withResolvers<void>();
    const held = Promise.withResolvers<void>();
    return {
      store: {
        ...inner,
        save: async (project) => {
          if (failsOnce) {
            failsOnce = false;
            throw new Error('the store went away');
          }
          if (holding) {
            holding = false;
            atTheSave.resolve();
            await held.promise;
          }
          await inner.save(project);
        },
      },
      hold: () => {
        holding = true;
      },
      saving: atTheSave.promise,
      release: () => held.resolve(),
      failTheNextSave: () => {
        failsOnce = true;
      },
    };
  };

  const aHeldRead = (
    timer: FakeTimer,
  ): {
    readonly folder: FakeFolder;
    readonly reading: Promise<void>;
    readonly hold: () => void;
    readonly release: () => void;
  } => {
    const held = Promise.withResolvers<void>();
    const atTheRead = Promise.withResolvers<void>();
    let holding = false;
    return {
      folder: aFakeFolder(timer, undefined, () => {
        if (!holding) return undefined;
        atTheRead.resolve();
        return held.promise;
      }),
      reading: atTheRead.promise,
      hold: () => {
        holding = true;
      },
      release: () => held.resolve(),
    };
  };

  const aChangedFileFoundOnOpen = async (
    options: {
      readonly folder?: FakeFolder;
      readonly timer?: FakeTimer;
      readonly store?: CopyingStore;
      readonly edit?: (text: string) => string;
      readonly bytes?: (text: string) => Uint8Array<ArrayBuffer>;
    } = {},
  ): Promise<World> => {
    const timer = options.timer ?? aFakeTimer();
    const folder = options.folder ?? aFakeFolder(timer);
    const store = options.store ?? copyingStore();
    await writtenByTheApp(folder, timer, store);
    const written = theFileOf(folder);
    if (options.bytes === undefined) {
      const edit = options.edit ?? ((text: string) => text);
      folder.files.set(
        theFileKey,
        edit(written.replace('the app wrote this', 'the file says this')),
      );
    } else {
      folder.bytes.set(theFileKey, options.bytes(written));
    }
    const opened = await openingTheKept(toyMethod, store, ids(), folder.folder, timer);
    await opened.settled();
    return { store, folder, timer, opened };
  };

  const aChangedFileFoundOnSave = async (): Promise<World> => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const store = copyingStore();
    await writtenByTheApp(folder, timer, store);
    const opened = await openingTheKept(toyMethod, store, ids(), folder.folder, timer);
    await opened.settled();
    folder.files.set(
      theFileKey,
      theFileOf(folder).replace('the app wrote this', 'the file says this'),
    );
    await opened.elaborate('id-2', 'title', 'typed since');
    timer.advance(2000);
    await opened.settled();
    return { store, folder, timer, opened };
  };

  const settlingRows: readonly [
    string,
    () => Promise<World>,
    (opened: OpenProject) => Promise<string | undefined>,
    string,
    string,
    string,
    string,
  ][] = [
    [
      'found on open, keeping mine',
      aChangedFileFoundOnOpen,
      keepMine,
      'the app wrote this',
      theFolderCopy,
      'the file says this',
      'the app wrote this',
    ],
    [
      'found on open, using the file’s',
      aChangedFileFoundOnOpen,
      useTheFile,
      'the file says this',
      theWorkingTitleCopy,
      'the app wrote this',
      'the file says this',
    ],
    [
      'found on save, keeping mine',
      aChangedFileFoundOnSave,
      keepMine,
      'typed since',
      theFolderCopy,
      'the file says this',
      'typed since',
    ],
    [
      'found on save, using the file’s',
      aChangedFileFoundOnSave,
      useTheFile,
      'the file says this',
      theWorkingTitleCopy,
      'typed since',
      'the file says this',
    ],
  ];

  it.each(settlingRows)(
    'puts the chosen version in the file and the browser, and the other in a copy, %s',
    async (_, found, choose, inTheFile, copyName, copyText, inTheBrowser) => {
      const { store, folder, timer, opened } = await found();

      await choose(opened);
      timer.advance(2000);
      await opened.settled();

      expect(folder.files.get(theFileKey)).toContain(inTheFile);
      expect(folder.files.get(copyName)).toContain(copyText);
      expect(store.saved()?.pieces.find(({ id }) => id === 'id-2')?.facets['title']).toBe(
        inTheBrowser,
      );
      expect(opened.read('id-2').facets.find(({ id }) => id === 'title')?.text).toBe(inTheBrowser);
      expect(opened.changes()).toEqual([]);
    },
  );

  it('rewrites the piece’s file where the writer keeps their own, with no typing', async () => {
    const { folder, timer, opened } = await aChangedFileFoundOnOpen();

    await keepMine(opened);
    timer.advance(2000);
    await opened.settled();

    expect(folder.files.get(theFileKey)).toContain('the app wrote this');
    expect(opened.stateOf('id-2')).toBe('written');
  });

  it('takes a file whose lines end CRLF, and does not refuse the write that follows', async () => {
    const { folder, timer, opened } = await aChangedFileFoundOnOpen({
      edit: (text) => text.replaceAll('\n', '\r\n'),
    });
    expect(folder.files.get(theFileKey)).toContain('\r\n');

    await useTheFile(opened);
    timer.advance(2000);
    await opened.settled();

    expect(folder.files.get(theFileKey)).not.toContain('\r\n');
    expect(opened.stateOf('id-2')).toBe('written');
    expect(opened.changes()).toEqual([]);
  });

  it.each([
    [
      'keeping mine',
      keepMine,
      (folder: FakeFolder, timer: FakeTimer) => aChangedFileFoundOnOpen({ folder, timer }),
    ],
    [
      'using the file’s',
      useTheFile,
      (folder: FakeFolder, timer: FakeTimer) =>
        aChangedFileFoundOnOpen({ folder, timer, edit: (text) => text.replaceAll('\n', '\r\n') }),
    ],
  ])(
    'retries a write that failed for now after %s, without asking again',
    async (_, choose, open) => {
      const timer = aFakeTimer();
      let attempts = 0;
      const folder = aFakeFolder(timer, () => {
        attempts += 1;
        if (attempts === 4) throw new Error('the disk went away');
      });
      const { opened } = await open(folder, timer);

      await choose(opened);
      timer.advance(2000);
      await opened.settled();
      expect(opened.stateOf('id-2')).toBe('waiting');

      timer.advance(2000);
      await opened.settled();

      expect(opened.stateOf('id-2')).toBe('written');
      expect(opened.changes()).toEqual([]);
    },
  );

  it.each([
    ['keeping mine', keepMine],
    ['using the file’s', useTheFile],
  ])('writes nothing and changes nothing where the copy cannot be saved, %s', async (_, choose) => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer, undefined, undefined, () => {
      throw new Error('the disk went away');
    });
    const { store, opened } = await aChangedFileFoundOnOpen({ folder, timer });
    const before = theFileOf(folder);
    const saved = store.saved();
    const saves = store.saveCount();
    const inTheBrowser = opened.read('id-2').facets.find(({ id }) => id === 'title')?.text;

    await expect(choose(opened)).rejects.toThrow('the disk went away');

    expect(folder.files.get(theFileKey)).toBe(before);
    expect(folder.copies).toEqual([]);
    expect(store.saved()).toEqual(saved);
    expect(store.saveCount()).toBe(saves);
    expect(opened.read('id-2').facets.find(({ id }) => id === 'title')?.text).toBe(inTheBrowser);
    expect(opened.stateOf('id-2')).toBe('changed');
  });

  it.each([
    ['keeping mine', keepMine],
    ['using the file’s', useTheFile],
  ])(
    'leaves the piece’s file and the browser’s copy as they were, and the piece still changed, where the browser will not save the choice, %s',
    async (_, choose) => {
      const { store, folder, opened } = await aChangedFileFoundOnOpen();
      const before = theFileOf(folder);
      const saved = store.saved();
      const inTheBrowser = opened.read('id-2').facets.find(({ id }) => id === 'title')?.text;
      store.refuse();

      await expect(choose(opened)).rejects.toThrow('the store would not save');

      expect(folder.files.get(theFileKey)).toBe(before);
      expect(store.saved()).toEqual(saved);
      expect(opened.read('id-2').facets.find(({ id }) => id === 'title')?.text).toBe(inTheBrowser);
      expect(opened.changes()).toHaveLength(1);
    },
  );

  it('shows the file’s new text and asks again where the file changed again before the choice', async () => {
    const { folder, opened } = await aChangedFileFoundOnOpen();
    folder.files.set(
      theFileKey,
      theFileOf(folder).replace('the file says this', 'the file says that'),
    );

    await keepMine(opened);

    expect(folder.files.get(theFileKey)).toContain('the file says that');
    expect(opened.stateOf('id-2')).toBe('changed');
    expect(opened.changes()[0]?.text).toContain('the file says that');
  });

  it('shows the file’s new text and asks again where the file changed again as the copy is made, on using the file’s', async () => {
    const timer = aFakeTimer();
    const release = Promise.withResolvers<void>();
    let copies = 0;
    const folder = aFakeFolder(timer, undefined, undefined, () => {
      copies += 1;
      if (copies === 1) return release.promise;
    });
    const { opened } = await aChangedFileFoundOnOpen({ folder, timer });

    const choosing = useTheFile(opened);
    folder.files.set(
      theFileKey,
      theFileOf(folder).replace('the file says this', 'the file says that'),
    );
    release.resolve();
    await choosing;

    expect(folder.files.get(theFileKey)).toContain('the file says that');
    expect(opened.stateOf('id-2')).toBe('changed');
    expect(opened.changes()[0]?.text).toContain('the file says that');
  });

  it('copies the text typed while the browser saves the choice, on using the file’s', async () => {
    const timer = aFakeTimer();
    const { store, hold, saving, release } = aStoreHoldingItsNextSave();
    const { folder, opened } = await aChangedFileFoundOnOpen({ store, timer });
    hold();

    const choosing = useTheFile(opened);
    await saving;
    await opened.elaborate('id-2', 'title', 'typed during the save');
    release();
    const copy = await choosing;
    timer.advance(2000);
    await opened.settled();

    expect(folder.files.get(theWorkingTitleCopy)).toContain('the app wrote this');
    expect(folder.files.get('item/Item 1 (from working-title) 2.md')).toContain(
      'typed during the save',
    );
    expect(copy).toBe('Item 1 (from working-title) 2.md');
    expect(opened.read('id-2').facets.find(({ id }) => id === 'title')?.text).toBe(
      'the file says this',
    );
    expect(opened.changes()).toEqual([]);
  });

  it('keeps the writer’s own where the text typed while the browser saves the choice cannot be copied', async () => {
    const timer = aFakeTimer();
    const { store, hold, saving, release } = aStoreHoldingItsNextSave();
    let copies = 0;
    const folder = aFakeFolder(timer, undefined, undefined, () => {
      copies += 1;
      if (copies === 2) throw new Error('the disk went away');
    });
    const { opened } = await aChangedFileFoundOnOpen({ store, folder, timer });
    hold();

    const choosing = useTheFile(opened);
    await saving;
    await opened.elaborate('id-2', 'title', 'typed during the save');
    release();

    await expect(choosing).rejects.toThrow('the disk went away');

    expect(folder.files.get(theWorkingTitleCopy)).toContain('the app wrote this');
    expect(folder.files.get(theFileKey)).toContain('the file says this');
    expect(opened.read('id-2').facets.find(({ id }) => id === 'title')?.text).toBe(
      'typed during the save',
    );
    expect(store.saved()?.pieces.find(({ id }) => id === 'id-2')?.facets['title']).toBe(
      'typed during the save',
    );
    expect(opened.stateOf('id-2')).toBe('changed');
  });

  it('keeps the writer’s own where the browser will not save the choice a second time', async () => {
    const timer = aFakeTimer();
    const { store, hold, saving, release, failTheNextSave } = aStoreHoldingItsNextSave();
    const { folder, opened } = await aChangedFileFoundOnOpen({ store, timer });
    hold();

    const choosing = useTheFile(opened);
    await saving;
    await opened.elaborate('id-2', 'title', 'typed during the save');
    failTheNextSave();
    release();

    await expect(choosing).rejects.toThrow('the store went away');

    expect(folder.files.get('item/Item 1 (from working-title) 2.md')).toContain(
      'typed during the save',
    );
    expect(folder.files.get(theFileKey)).toContain('the file says this');
    expect(opened.read('id-2').facets.find(({ id }) => id === 'title')?.text).toBe(
      'typed during the save',
    );
    expect(store.saved()?.pieces.find(({ id }) => id === 'id-2')?.facets['title']).toBe(
      'typed during the save',
    );
    expect(opened.stateOf('id-2')).toBe('changed');
  });

  it('puts the writer’s own back in the browser where the file changes again after the choice is saved', async () => {
    const timer = aFakeTimer();
    const { store, hold, saving, release } = aStoreHoldingItsNextSave();
    const { folder, opened } = await aChangedFileFoundOnOpen({ store, timer });
    hold();

    const choosing = useTheFile(opened);
    await saving;
    await opened.elaborate('id-2', 'title', 'typed during the save');
    folder.files.set(
      theFileKey,
      theFileOf(folder).replace('the file says this', 'the file says that'),
    );
    release();

    await expect(choosing).resolves.toBeUndefined();

    expect(store.saved()?.pieces.find(({ id }) => id === 'id-2')?.facets['title']).toBe(
      'typed during the save',
    );
    expect(opened.stateOf('id-2')).toBe('changed');
    expect(opened.changes()[0]?.text).toContain('the file says that');
  });

  it('makes a second copy holding the text typed while the first was being saved', async () => {
    const timer = aFakeTimer();
    const release = Promise.withResolvers<void>();
    let copies = 0;
    const folder = aFakeFolder(timer, undefined, undefined, () => {
      copies += 1;
      if (copies === 1) return release.promise;
    });
    const { store, opened } = await aChangedFileFoundOnOpen({ folder, timer });

    const choosing = useTheFile(opened);
    await opened.elaborate('id-2', 'title', 'typed during the copy');
    const saves = store.saveCount();
    release.resolve();
    await choosing;

    expect(store.saveCount()).toBe(saves + 1);
    expect(folder.files.get(theWorkingTitleCopy)).toContain('the app wrote this');
    expect(folder.files.get('item/Item 1 (from working-title) 2.md')).toContain(
      'typed during the copy',
    );
    expect(opened.read('id-2').facets.find(({ id }) => id === 'title')?.text).toBe(
      'the file says this',
    );
  });

  it('copies the text typed while the file is read again, on using the file’s', async () => {
    const timer = aFakeTimer();
    const { folder, reading, hold, release } = aHeldRead(timer);
    const { opened } = await aChangedFileFoundOnOpen({ folder, timer });
    hold();

    const choosing = useTheFile(opened);
    await reading;
    await opened.elaborate('id-2', 'title', 'typed during the re-read');
    release();
    await choosing;

    expect(folder.files.get(theWorkingTitleCopy)).toContain('the app wrote this');
    expect(folder.files.get('item/Item 1 (from working-title) 2.md')).toContain(
      'typed during the re-read',
    );
    expect(opened.read('id-2').facets.find(({ id }) => id === 'title')?.text).toBe(
      'the file says this',
    );
  });

  it('writes the text typed while the file is read again, on keeping mine, with the file’s in a copy', async () => {
    const timer = aFakeTimer();
    const { folder, reading, hold, release } = aHeldRead(timer);
    const { opened } = await aChangedFileFoundOnOpen({ folder, timer });
    hold();

    const choosing = keepMine(opened);
    await reading;
    await opened.elaborate('id-2', 'title', 'typed during the re-read');
    release();
    await choosing;
    timer.advance(2000);
    await opened.settled();

    expect(folder.files.get(theFolderCopy)).toContain('the file says this');
    expect(folder.files.get(theFileKey)).toContain('typed during the re-read');
    expect(opened.read('id-2').facets.find(({ id }) => id === 'title')?.text).toBe(
      'typed during the re-read',
    );
  });

  it.each([
    ['keeping mine', keepMine],
    ['using the file’s', useTheFile],
  ])(
    'does not ask again where the folder reconnects while the browser saves the choice, %s',
    async (_, choose) => {
      const { store, hold, saving, release } = aStoreHoldingItsNextSave();
      const { folder, opened } = await aChangedFileFoundOnOpen({ store });
      hold();

      const choosing = choose(opened);
      await saving;
      opened.reconnect(folder.folder);
      await vi.waitFor(() => expect(opened.stateOf('id-2')).toBe('changed'));
      release();
      await choosing;

      expect(opened.changes()).toEqual([]);
    },
  );

  it.each([
    ['keeping mine', keepMine],
    ['using the file’s', useTheFile],
  ])(
    'shows the file’s new text where the folder reconnects and the file then changes again as the copy is made, %s',
    async (_, choose) => {
      const timer = aFakeTimer();
      const release = Promise.withResolvers<void>();
      const folder = aFakeFolder(timer, undefined, undefined, () => release.promise);
      const { opened } = await aChangedFileFoundOnOpen({ folder, timer });

      const choosing = choose(opened);
      opened.reconnect(folder.folder);
      await vi.waitFor(() => expect(opened.stateOf('id-2')).toBe('changed'));
      folder.files.set(
        theFileKey,
        theFileOf(folder).replace('the file says this', 'the file says that'),
      );
      release.resolve();
      await choosing;

      expect(opened.changes()[0]?.text).toContain('the file says that');
    },
  );

  it('makes the second copy in the folder reconnected while the first was being made', async () => {
    const timer = aFakeTimer();
    const release = Promise.withResolvers<void>();
    const before = aFakeFolder(timer, undefined, undefined, () => release.promise);
    const { opened } = await aChangedFileFoundOnOpen({ folder: before, timer });
    const after = aFakeFolder(timer);
    after.files.set(theFileKey, theFileOf(before));

    const choosing = useTheFile(opened);
    await opened.elaborate('id-2', 'title', 'typed during the copy');
    opened.reconnect(after.folder);
    release.resolve();
    await choosing;

    expect(before.copies).toHaveLength(1);
    expect(after.copies).toHaveLength(1);
    expect(after.files.get(theWorkingTitleCopy)).toContain('typed during the copy');
  });

  it('makes one copy when the writer chooses twice', async () => {
    const timer = aFakeTimer();
    const release = Promise.withResolvers<void>();
    let copies = 0;
    const folder = aFakeFolder(timer, undefined, undefined, () => {
      copies += 1;
      if (copies === 1) return release.promise;
    });
    const { opened } = await aChangedFileFoundOnOpen({ folder, timer });

    const first = keepMine(opened);
    const second = keepMine(opened);
    release.resolve();
    await Promise.all([first, second]);

    expect(folder.copies).toHaveLength(1);
  });

  it('asks again where the app is opened again while the change is unsettled', async () => {
    const { store, folder, timer, opened } = await aChangedFileFoundOnOpen();
    expect(opened.changes().map(({ id }) => id)).toEqual(['id-2']);

    const reloaded = await openingTheKept(toyMethod, store, ids(), folder.folder, timer);
    await reloaded.settled();

    expect(reloaded.changes().map(({ id }) => id)).toEqual(['id-2']);
  });

  it('names the changed piece and offers the file’s text', async () => {
    const { opened } = await aChangedFileFoundOnOpen();

    expect(opened.changes()).toMatchObject([{ id: 'id-2', name: 'Item 1', usable: true }]);
    expect(opened.changes()[0]?.text).toContain('the file says this');
  });

  it('tells a listener that watched before the folder was connected of a file changed outside the app', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const store = copyingStore();
    await writtenByTheApp(folder, timer, store);
    folder.files.set(
      theFileKey,
      theFileOf(folder).replace('the app wrote this', 'the file says this'),
    );
    const opened = await openingTheKept(toyMethod, store, ids(), undefined, timer);
    let told = 0;
    opened.watchChanges(() => {
      told += 1;
    });

    opened.connect(folder.folder);
    await opened.settled();

    expect(opened.changes().map(({ id }) => id)).toEqual(['id-2']);
    expect(told).toBeGreaterThan(0);
  });

  it('stops telling a listener that stopped before the folder was connected', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const store = copyingStore();
    await writtenByTheApp(folder, timer, store);
    folder.files.set(
      theFileKey,
      theFileOf(folder).replace('the app wrote this', 'the file says this'),
    );
    const opened = await openingTheKept(toyMethod, store, ids(), undefined, timer);
    let told = 0;
    const stop = opened.watchChanges(() => {
      told += 1;
    });

    stop();
    opened.connect(folder.folder);
    await opened.settled();

    expect(opened.changes().map(({ id }) => id)).toEqual(['id-2']);
    expect(told).toBe(0);
  });

  it('tells a listener that the changes are gone once reconnected to a folder without them', async () => {
    const { timer, opened } = await aChangedFileFoundOnOpen();
    let held = opened.changes().length;
    opened.watchChanges(() => {
      held = opened.changes().length;
    });

    opened.reconnect(aFakeFolder(timer).folder);

    expect(held).toBe(0);
  });

  it('tells a listener when the changed piece settles, and stops when it is asked to', async () => {
    const { folder, timer, opened } = await aChangedFileFoundOnOpen();
    let told = 0;
    const stop = opened.watchChanges(() => {
      told += 1;
    });

    await keepMine(opened);
    expect(told).toBe(1);
    timer.advance(2000);
    await opened.settled();

    stop();
    folder.files.set(
      theFileKey,
      theFileOf(folder).replace('the app wrote this', 'the file says that'),
    );
    await opened.elaborate('id-2', 'title', 'typed after the stop');
    timer.advance(2000);
    await opened.settled();

    expect(opened.stateOf('id-2')).toBe('changed');
    expect(told).toBe(1);
  });

  it('does not write a changed piece while the writer types, and still saves their typing', async () => {
    const { store, folder, timer, opened } = await aChangedFileFoundOnOpen();
    const written = folder.writes.length;

    await opened.elaborate('id-2', 'title', 'typed while changed');
    timer.advance(10000);
    await opened.settled();

    expect(folder.writes).toHaveLength(written);
    expect(store.saved()?.pieces.find(({ id }) => id === 'id-2')?.facets['title']).toBe(
      'typed while changed',
    );
    expect(opened.stateOf('id-2')).toBe('changed');
  });

  it('reports a file that does not decode as UTF-8 as unusable', async () => {
    const { opened } = await aChangedFileFoundOnOpen({ bytes: withOneByteNotUtf8 });

    expect(opened.stateOf('id-2')).toBe('changed');
    expect(opened.changes()).toMatchObject([{ id: 'id-2', usable: false }]);
  });

  it('reports a file whose headings do not read back as unusable', async () => {
    const { opened } = await aChangedFileFoundOnOpen({
      edit: (text) => text.replace('## Title\n', ''),
    });

    expect(opened.changes()).toMatchObject([{ id: 'id-2', usable: false }]);
  });

  it('keeps the writer’s own where the file cannot be used', async () => {
    const { opened } = await aChangedFileFoundOnOpen({ bytes: withOneByteNotUtf8 });

    expect(await keepMine(opened)).toBe('Item 1 (from the folder).md');
  });

  it('refuses to use a file that is not valid UTF-8, leaving the piece changed and nothing copied', async () => {
    const { folder, opened } = await aChangedFileFoundOnOpen({ bytes: withOneByteNotUtf8 });

    expect(await useTheFile(opened)).toBeUndefined();

    expect(folder.copies).toEqual([]);
    expect(opened.stateOf('id-2')).toBe('changed');
    expect(opened.changes()).toHaveLength(1);
  });

  it.each([
    ['keeping mine', keepMine, 'the app wrote this', theFolderCopy, 'the file says this'],
    [
      'using the file’s',
      useTheFile,
      'the file says this',
      theWorkingTitleCopy,
      'the app wrote this',
    ],
  ])(
    'carries out %s where the file is deleted, writing the piece’s file again and keeping the other version',
    async (_, choose, inTheFile, copyName, copyText) => {
      const { folder, timer, opened } = await aChangedFileFoundOnOpen();
      folder.files.delete(theFileKey);
      folder.bytes.delete(theFileKey);

      const copy = await choose(opened);
      timer.advance(2000);
      await opened.settled();

      expect(folder.files.get(theFileKey)).toContain(inTheFile);
      expect(folder.files.get(copyName)).toContain(copyText);
      expect(copy).toBe(copyName.slice(copyName.indexOf('/') + 1));
      expect(opened.read('id-2').facets.find(({ id }) => id === 'title')?.text).toBe(inTheFile);
      expect(opened.stateOf('id-2')).toBe('written');
      expect(opened.changes()).toEqual([]);
    },
  );

  it('gives the name of the copy the other version is saved as', async () => {
    const { opened } = await aChangedFileFoundOnOpen();

    expect(await keepMine(opened)).toBe('Item 1 (from the folder).md');
  });

  it('gives nothing where there is no change to settle', async () => {
    const { opened } = await aChangedFileFoundOnOpen();

    await keepMine(opened);

    expect(await keepMine(opened)).toBeUndefined();
  });
});

const theStoryFile = (summary: string): string =>
  pieceFileText({
    directory: 'story',
    stem: 'The story',
    id: 'the story',
    definition: 'story',
    parent: null,
    order: 0,
    facets: [
      { label: 'One-sentence summary', text: summary },
      { label: 'One-paragraph summary', text: '' },
    ],
  });

const theBeatFile = (summary: string): string =>
  pieceFileText({
    directory: 'beat',
    stem: 'Beat 2',
    id: 'beat 2',
    definition: 'beat',
    parent: 'the story',
    order: 0,
    facets: [
      { label: 'One-sentence summary', text: summary },
      { label: 'Paragraph', text: '' },
      { label: 'Page', text: '' },
    ],
  });

const heldFrom = (folder: FakeFolder): HeldProject => ({
  name: 'The Ferryman',
  title: 'The Ferryman',
  method: snowflakeExtended.name,
  version: snowflakeExtended.version,
  files: [...folder.files].map(([key, text]) => {
    const at = key.indexOf('/');
    return { directory: key.slice(0, at), name: key.slice(at + 1), blob: new Blob([text]) };
  }),
  folder: folder.folder,
});

const savingStore = (): ProjectStore & { saved(): Project | undefined } => {
  let saved: Project | undefined;
  return {
    ...inMemory(),
    load: async () => saved,
    save: async (project) => {
      saved = project;
    },
    saved: () => saved,
  };
};

const labels = ['from the folder', 'from working-title'];

describe('opening a project from its folder', () => {
  it('opens the project its files hold, kept in the browser, writing nothing back', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    folder.files.set('story/The story.md', theStoryFile('A ferryman learns the truth'));
    folder.files.set('beat/Beat 2.md', theBeatFile('Maren rows out'));
    const store = savingStore();

    const result = await openFromItsFolder(
      snowflakeExtended,
      store,
      heldFrom(folder),
      labels,
      ids(),
      timer,
    );
    timer.advance(10000);
    await result?.opened.settled();

    expect(result?.opened.title).toBe('The Ferryman');
    expect(result?.opened.root.facets[0]?.text).toBe('A ferryman learns the truth');
    expect(result?.opened.root.children[0]?.facets[0]?.text).toBe('Maren rows out');
    expect(store.saved()?.folder).toBe('The Ferryman');
    expect(folder.writes).toEqual([]);
    expect(result?.opened.changes()).toEqual([]);
  });

  it('is on screen in the browser, under the folder it was opened from', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    folder.files.set('story/The story.md', theStoryFile('A ferryman learns the truth'));
    const store = inMemory();

    await openFromItsFolder(snowflakeExtended, store, heldFrom(folder), labels, ids(), timer);

    expect((await store.load())?.folder).toBe('The Ferryman');
  });

  it('shows a file it could not read as laid out as a changed file, and writes nothing over it', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const edited = `${theBeatFile('Maren rows out')}## My own notes\n`;
    folder.files.set('story/The story.md', theStoryFile(''));
    folder.files.set('beat/Beat 2.md', edited);

    const result = await openFromItsFolder(
      snowflakeExtended,
      savingStore(),
      heldFrom(folder),
      labels,
      ids(),
      timer,
    );
    await vi.waitFor(() => expect(result?.opened.changes()).toHaveLength(1));
    timer.advance(10000);
    await result?.opened.settled();

    expect(result?.opened.changes()[0]).toMatchObject({
      id: 'beat 2',
      text: edited,
      usable: false,
    });
    expect(folder.files.get('beat/Beat 2.md')).toBe(edited);
  });

  it('mints its own ids for the pieces it makes when it is opened with no id maker', async () => {
    const result = await openFromItsFolder(
      snowflakeExtended,
      savingStore(),
      heldFrom(aFakeFolder(aFakeTimer())),
      labels,
    );
    const theStory = result!.opened.root.id;

    const { added } = await result!.opened.branch(theStory);

    expect(theStory).toEqual(expect.any(String));
    expect(added).toEqual(expect.any(String));
    expect(added).not.toBe(theStory);
    await result!.opened.leave();
  });

  it('gives the files it left out and the new pieces it made', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    folder.files.set('story/The story.md', theStoryFile(''));
    folder.files.set('beat/Beat 4.md', 'not a piece');

    const result = await openFromItsFolder(
      snowflakeExtended,
      savingStore(),
      heldFrom(folder),
      labels,
      ids(),
      timer,
    );

    expect(result?.unopened).toEqual(['beat/Beat 4.md']);
    expect(result?.rehomed).toEqual([]);
  });

  it('opens nothing from a folder kept by another method, and keeps nothing in the browser', async () => {
    const timer = aFakeTimer();
    const store = savingStore();

    const result = await openFromItsFolder(
      snowflakeExtended,
      store,
      { ...heldFrom(aFakeFolder(timer)), method: 'save-the-cat' },
      labels,
      ids(),
      timer,
    );

    expect(result).toBeUndefined();
    expect(store.saved()).toBeUndefined();
  });
});

describe('a story file written before the story’s paragraph was added', () => {
  const theStoryKey = 'story/The story.md';
  const theHeader = '---\nid: "the story"\ndefinition: "story"\nparent: null\norder: 0\n---\n';
  const before = `${theHeader}## One-sentence summary\nA ferryman learns the truth\n`;

  const openedFromIt = async (file = before) => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    folder.files.set(theStoryKey, file);
    const store = savingStore();
    const result = await openFromItsFolder(
      snowflakeExtended,
      store,
      heldFrom(folder),
      labels,
      ids(),
      timer,
    );
    const { opened } = result!;
    const afterTheWait = async (): Promise<void> => {
      timer.advance(10000);
      await opened.settled();
    };
    await afterTheWait();
    return { folder, opened, store, timer, afterTheWait };
  };

  const textsOf = (opened: OpenProject): readonly string[] =>
    opened.read('the story').facets.map(({ text }) => text);

  it('opens with its sentence and an empty paragraph, unchanged, writing nothing back', async () => {
    const { folder, opened } = await openedFromIt();

    expect(textsOf(opened)).toEqual(['A ferryman learns the truth', '']);
    expect(opened.changes()).toEqual([]);
    expect(opened.stateOf('the story')).toBe('written');
    expect(folder.writes).toEqual([]);
  });

  it('writes nothing back where its sentence was never written', async () => {
    const { folder, opened } = await openedFromIt(`${theHeader}## One-sentence summary\n`);

    expect(textsOf(opened)).toEqual(['', '']);
    expect(folder.writes).toEqual([]);
  });

  it('writes nothing back when the browser’s copy is opened again', async () => {
    const { folder, store, timer } = await openedFromIt();

    const again = await openProject(
      snowflakeExtended,
      store,
      store.saved()!,
      ids(),
      folder.folder,
      timer,
    );
    timer.advance(10000);
    await again.settled();

    expect(again.changes()).toEqual([]);
    expect(folder.writes).toEqual([]);
  });

  it.each([
    [
      'the sentence',
      'one-sentence-summary',
      '## One-sentence summary\nThe river took him\n## One-paragraph summary\n',
    ],
    [
      'the paragraph',
      'one-paragraph-summary',
      '## One-sentence summary\nA ferryman learns the truth\n## One-paragraph summary\nThe river took him\n',
    ],
  ])('gains the paragraph’s section once the writer changes %s', async (_, facet, sections) => {
    const { folder, opened, afterTheWait } = await openedFromIt();

    await opened.elaborate('the story', facet, 'The river took him');
    await afterTheWait();

    expect(folder.files.get(theStoryKey)).toBe(`${theHeader}${sections}`);
    expect(opened.changes()).toEqual([]);
  });

  it('can be used where it was edited outside the app, keeping the paragraph typed here in a copy', async () => {
    const { folder, opened, afterTheWait } = await openedFromIt();
    const edited = before.replace('the truth', 'the whole truth');
    folder.files.set(theStoryKey, edited);
    await opened.elaborate('the story', 'one-paragraph-summary', 'Typed in the app');
    await afterTheWait();
    expect(opened.changes()).toMatchObject([{ id: 'the story', text: edited, usable: true }]);

    await opened.useTheFiles('the story', 'from working-title');
    await afterTheWait();

    expect(textsOf(opened)).toEqual(['A ferryman learns the whole truth', '']);
    expect(opened.changes()).toEqual([]);
    expect(folder.files.get(theStoryKey)).toBe(edited);
    expect(folder.files.get('story/The story (from working-title).md')).toContain(
      'Typed in the app',
    );
  });
});

describe('opening the copy the browser holds', () => {
  const theFerryman = async (
    folder: FakeFolder,
    store: ProjectStore,
    timer: FakeTimer,
  ): Promise<void> => {
    folder.files.set('story/The story.md', theStoryFile('A ferryman learns the truth'));
    folder.files.set('beat/Beat 2.md', theBeatFile('Maren rows out'));
    const { opened } = (await openFromItsFolder(
      snowflakeExtended,
      store,
      heldFrom(folder),
      labels,
      ids(),
      timer,
    ))!;
    await opened.leave();
    await store.close();
  };

  const opening = async (folder: FakeFolder, store: ProjectStore, timer: FakeTimer) =>
    (await openTheBrowsersCopy(snowflakeExtended, store, 'The Ferryman', undefined, timer))!;

  const theProjectsFolderHolding = (
    folder: FakeFolder,
    over: Partial<ProjectFolders> = {},
  ): ProjectFolders => ({
    folderFor: async () => folder.folder,
    open: async () => heldFrom(folder),
    ...over,
  });

  const staged = async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const store = inMemory();
    await theFerryman(folder, store, timer);
    return { timer, folder, store };
  };

  it('opens it as the browser holds it, on screen, with no folder yet', async () => {
    const { timer, folder, store } = await staged();

    const copy = await opening(folder, store, timer);

    expect(copy.opened.title).toBe('The Ferryman');
    expect(copy.opened.root.children[0]?.facets[0]?.text).toBe('Maren rows out');
    expect(copy.opened.folder).toBeUndefined();
    expect((await store.load())?.folder).toBe('The Ferryman');
  });

  it('opens nothing, and leaves the screen as it was, where the browser holds no copy', async () => {
    const store = inMemory();

    const copy = await openTheBrowsersCopy(snowflakeExtended, store, 'Salt Road');

    expect(copy).toBeUndefined();
    expect(await store.load()).toBeUndefined();
  });

  it('connects its folder, reports a file changed since, and names the files it has no piece for', async () => {
    const { timer, folder, store } = await staged();
    folder.files.set('beat/Beat 2.md', theBeatFile('Maren burns the log'));
    folder.files.set('beat/Beat 4.md', 'not a piece');
    const copy = await opening(folder, store, timer);

    const unopened = await copy.connect(theProjectsFolderHolding(folder), labels);
    await copy.opened.settled();

    expect(unopened).toEqual(['beat/Beat 4.md']);
    expect(copy.opened.folder).toBe(folder.folder);
    expect(copy.opened.changes().map(({ id }) => id)).toEqual(['beat 2']);
  });

  it('connects its folder before its files are read, and names none where they cannot be', async () => {
    const { timer, folder, store } = await staged();
    folder.files.set('beat/Beat 4.md', 'not a piece');
    const copy = await opening(folder, store, timer);
    const reading = Promise.withResolvers<undefined>();

    const connecting = copy.connect(
      theProjectsFolderHolding(folder, { open: () => reading.promise }),
      labels,
    );

    await vi.waitFor(() => expect(copy.opened.folder).toBe(folder.folder));
    reading.resolve(undefined);
    expect(await connecting).toEqual([]);
  });

  it('names no file of a piece added while the files were being read', async () => {
    const { timer, folder, store } = await staged();
    const copy = await opening(folder, store, timer);
    const reading = Promise.withResolvers<HeldProject>();
    const connecting = copy.connect(
      theProjectsFolderHolding(folder, { open: () => reading.promise }),
      labels,
    );
    await vi.waitFor(() => expect(copy.opened.folder).toBe(folder.folder));

    await copy.opened.branch(copy.opened.root.id);
    timer.advance(2000);
    await copy.opened.settled();
    expect([...folder.files.keys()]).toContain('beat/Beat 2 (2).md');
    reading.resolve(heldFrom(folder));

    expect(await connecting).toEqual([]);
  });

  it('leaves alone a folder that is not this project’s', async () => {
    const { timer, folder, store } = await staged();
    folder.files.set('beat/Beat 4.md', 'not a piece');
    const copy = await opening(folder, store, timer);

    const found = await copy.connect(
      theProjectsFolderHolding(folder, { folderFor: async () => undefined }),
      labels,
    );

    expect(found).toBe('not-found');
    expect(copy.opened.folder).toBeUndefined();
  });

  it('leaves its folder alone where the writer left it before the folder was read', async () => {
    const { timer, folder, store } = await staged();
    const copy = await opening(folder, store, timer);
    await copy.opened.leave();

    await copy.connect(theProjectsFolderHolding(folder), labels);

    expect(copy.opened.folder).toBeUndefined();
  });
});

describe('leaving an open project', () => {
  it('writes what is waiting before it is left, with no pause', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const opened = await openingTheKept(
      toyMethod,
      storeOf(twoItems()),
      ids(),
      folder.folder,
      timer,
    );
    await opened.elaborate('id-2', 'title', 'typed just before leaving');

    await opened.leave();

    expect(folder.files.get('item/Item 1.md')).toContain('typed just before leaving');
    expect(timer.now()).toBe(0);
  });

  it('is left at once where it has no folder', async () => {
    const opened = await openingTheKept(toyMethod, storeOf(twoItems()), ids());

    await expect(opened.leave()).resolves.toBeUndefined();
  });

  it('is left where a write fails, and neither writes nor saves after that', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer, () => {
      throw new Error('the disk went away');
    });
    const store = copyingStore();
    await store.save(twoItems());
    const opened = await openingTheKept(toyMethod, store, ids(), folder.folder, timer);

    await opened.leave();
    const saves = store.saveCount();
    const writes = folder.writes.length;
    timer.advance(20000);
    await opened.settled();

    expect(writes).toBe(3);
    expect(folder.writes).toHaveLength(3);
    expect(store.saveCount()).toBe(saves);
  });

  it('is left after 2 s where a write never ends', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer, () => new Promise<void>(() => undefined));
    const opened = await openingTheKept(
      toyMethod,
      storeOf(twoItems()),
      ids(),
      folder.folder,
      timer,
    );
    let left = false;

    const leaving = opened.leave().then(() => {
      left = true;
    });
    await vi.waitFor(() => expect(folder.writes).toHaveLength(3));
    timer.advance(1999);
    await Promise.resolve();
    expect(left).toBe(false);
    timer.advance(1);
    await leaving;

    expect(left).toBe(true);
  });

  it('waits for the version the writer chose to be kept', async () => {
    const copying = Promise.withResolvers<void>();
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer, undefined, undefined, () => copying.promise);
    folder.files.set('item/Item 1.md', 'the writer’s own text');
    const opened = await openingTheKept(
      toyMethod,
      storeOf(twoItems()),
      ids(),
      folder.folder,
      timer,
    );
    await vi.waitFor(() => expect(opened.changes()).toHaveLength(1));
    void opened.keepMine('id-2', 'from the folder');

    const leaving = opened.leave();
    copying.resolve();
    await leaving;

    expect(folder.files.get('item/Item 1 (from the folder).md')).toBe('the writer’s own text');
    expect(folder.files.get('item/Item 1.md')).toContain('id: "id-2"');
  });

  it('waits until a version is kept, where the writer chose it as the last writes were ending', async () => {
    const writing = Promise.withResolvers<void>();
    const copying = Promise.withResolvers<void>();
    const timer = aFakeTimer();
    const folder = aFakeFolder(
      timer,
      (piece) => (piece.id === 'id-3' ? writing.promise : undefined),
      undefined,
      () => copying.promise,
    );
    folder.files.set('item/Item 1.md', 'the writer’s own text');
    const store = copyingStore();
    await store.save(twoItems());
    const opened = await openingTheKept(toyMethod, store, ids(), folder.folder, timer);
    await vi.waitFor(() => expect(opened.changes()).toHaveLength(1));
    let left = false;
    const leaving = opened.leave().then(() => {
      left = true;
    });
    await vi.waitFor(() => expect(folder.writes).toHaveLength(2));

    const choosing = opened.keepMine('id-2', 'from the folder');
    writing.resolve();
    await vi.waitFor(() => expect(folder.finished).toHaveLength(2));
    await new Promise((resolve) => setTimeout(resolve));
    expect(left).toBe(false);
    copying.resolve();
    await choosing;
    await leaving;

    expect(folder.files.get('item/Item 1.md')).toContain('id: "id-2"');
  });

  it('saves nothing of a version chosen too late to be kept', async () => {
    const copying = Promise.withResolvers<void>();
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer, undefined, undefined, () => copying.promise);
    folder.files.set('item/Item 1.md', 'the writer’s own text');
    const store = copyingStore();
    await store.save(twoItems());
    const opened = await openingTheKept(toyMethod, store, ids(), folder.folder, timer);
    await vi.waitFor(() => expect(opened.changes()).toHaveLength(1));
    const choosing = opened.keepMine('id-2', 'from the folder');
    const leaving = opened.leave();
    await vi.waitFor(() => expect(folder.finished).toHaveLength(2));
    timer.advance(2000);
    await leaving;
    const saves = store.saveCount();

    copying.resolve();
    await choosing;

    expect(store.saveCount()).toBe(saves);
  });
});

interface TakenStore extends ProjectStore {
  readonly did: string[];
  readonly saves: () => number;
  refuseSaves(): void;
}

const aStoreAnotherWindowCanTake = (): TakenStore => {
  let kept: Project | undefined;
  let refuses = false;
  let saves = 0;
  let claim: PromiseWithResolvers<void> | undefined;
  const did: string[] = [];
  const theRefusal = new Error('this window’s claim was taken');
  return {
    did,
    saves: () => saves,
    refuseSaves: () => {
      refuses = true;
    },
    load: async () => {
      did.push('load');
      return kept;
    },
    save: async (project) => {
      did.push('save');
      saves += 1;
      if (refuses) throw theRefusal;
      kept = structuredClone(project);
    },
    copyOf: async () => {
      did.push('copyOf');
      return kept;
    },
    copies: async () => [],
    show: async () => {
      did.push('show');
    },
    close: async () => {
      did.push('close');
    },
    claim: async () => {
      did.push('claim');
      claim?.resolve();
      claim = Promise.withResolvers<void>();
      return { taken: claim.promise };
    },
    refusedTheSave: (error) => error === theRefusal,
  };
};

const theSummaryFacet = snowflakeExtended.rootDefinition.facets[0]?.id ?? '';

const heldInThe = (folder: FakeFolder) => async () => ({
  kind: 'connected' as const,
  folder: folder.folder,
});

const aProjectInItsFolder = async (
  store: TakenStore,
  folder: FakeFolder,
  timer: FakeTimer,
): Promise<OpenProject> => {
  folder.files.set('story/The story.md', theStoryFile(''));
  folder.files.set('beat/Beat 2.md', theBeatFile(''));
  const opening = await openFromItsFolder(
    snowflakeExtended,
    store,
    heldFrom(folder),
    labels,
    ids(),
    timer,
  );
  if (opening === undefined) throw new Error('the folder held no project');
  return opening.opened;
};

const theCopyOpenedAgain = async (
  store: TakenStore,
  folder: FakeFolder,
  timer: FakeTimer,
): Promise<OpenProject> => {
  const opening = await openTheShownProject(
    snowflakeExtended,
    store,
    heldInThe(folder),
    ids(),
    timer,
  );
  if (opening === undefined) throw new Error('nothing was on screen to open');
  return opening.opened;
};

const resolvedBy = (one: Promise<void>): (() => boolean) => {
  let done = false;
  void one.then(() => {
    done = true;
  });
  return () => done;
};

const droppedWhenAnotherWindowClaims = async (
  opened: OpenProject,
  store: TakenStore,
  folder: string,
): Promise<void> => {
  const wasTold = resolvedBy(opened.taken);

  await store.claim(folder);

  await vi.waitFor(() => expect(wasTold()).toBe(true));
};

describe('the claim a window makes as it opens a project', () => {
  it('claims the folder before it reads the copy of the project the window showed', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const store = aStoreAnotherWindowCanTake();
    await store.save({ ...aProject(story(beat())), folder: 'The Ferryman' });
    store.did.length = 0;

    await theCopyOpenedAgain(store, folder, timer);

    expect(store.did).toEqual(['load', 'claim', 'copyOf']);
  });

  it('claims the folder before it reads the browser’s copy of a project opened from the list', async () => {
    const timer = aFakeTimer();
    const store = aStoreAnotherWindowCanTake();
    await store.save({ ...aProject(story(beat())), folder: 'The Ferryman' });
    store.did.length = 0;

    await openTheBrowsersCopy(snowflakeExtended, store, 'The Ferryman', ids(), timer);

    expect(store.did).toEqual(['claim', 'copyOf', 'show']);
  });

  it('claims the folder before it writes the project it restores from that folder', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const store = aStoreAnotherWindowCanTake();

    await aProjectInItsFolder(store, folder, timer);

    expect(store.did).toEqual(['claim', 'save', 'show']);
  });

  it('claims the folder before it saves a project just started', async () => {
    const timer = aFakeTimer();
    const store = aStoreAnotherWindowCanTake();

    await startProject(snowflakeExtended, store, 'The Ferryman', aStartedProject, ids(), timer);

    expect(store.did).toEqual(['claim', 'save', 'show']);
  });

  it('opens the copy saved while it was claiming, over the one it read first', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const store = aStoreAnotherWindowCanTake();
    await store.save({ ...aProject(story(beat())), title: 'The Ferryman', folder: 'The Ferryman' });
    const savedWhileClaiming: TakenStore = {
      ...store,
      claim: async (name) => {
        await store.save({
          ...aProject(story(beat())),
          title: 'Salt Road',
          folder: 'The Ferryman',
        });
        return await store.claim(name);
      },
    };

    const opened = await theCopyOpenedAgain(savedWhileClaiming, folder, timer);

    expect(opened.title).toBe('Salt Road');
  });

  it('drops what it opened at start-up when another window claims the folder', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const store = aStoreAnotherWindowCanTake();
    await store.save({ ...aProject(story(beat())), folder: 'The Ferryman' });
    const opened = await theCopyOpenedAgain(store, folder, timer);

    await droppedWhenAnotherWindowClaims(opened, store, 'The Ferryman');
  });

  it('drops the browser’s copy it opened from the list when another window claims the folder', async () => {
    const timer = aFakeTimer();
    const store = aStoreAnotherWindowCanTake();
    await store.save({ ...aProject(story(beat())), folder: 'The Ferryman' });
    const copy = await openTheBrowsersCopy(snowflakeExtended, store, 'The Ferryman', ids(), timer);
    if (copy === undefined) throw new Error('the browser held no copy');

    await droppedWhenAnotherWindowClaims(copy.opened, store, 'The Ferryman');
  });

  it('drops the project it opened from its folder when another window claims it', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const store = aStoreAnotherWindowCanTake();
    const opened = await aProjectInItsFolder(store, folder, timer);

    await droppedWhenAnotherWindowClaims(opened, store, 'The Ferryman');
  });

  it('drops the project it started when another window claims its folder', async () => {
    const timer = aFakeTimer();
    const store = aStoreAnotherWindowCanTake();
    const opened = await startProject(
      snowflakeExtended,
      store,
      'The Ferryman',
      aStartedProject,
      ids(),
      timer,
    );

    await droppedWhenAnotherWindowClaims(opened, store, 'The Ferryman');
  });
});

describe('opening the project the window showed', () => {
  it('opens nothing where the store shows the window no project', async () => {
    const timer = aFakeTimer();
    const store = aStoreAnotherWindowCanTake();

    const opening = await openTheShownProject(
      snowflakeExtended,
      store,
      heldInThe(aFakeFolder(timer)),
      ids(),
      timer,
    );

    expect(opening).toBeUndefined();
    expect(store.did).toEqual(['load']);
  });

  it('opens a shown project that has no folder of its own, without making a claim', async () => {
    const timer = aFakeTimer();
    const store = aStoreAnotherWindowCanTake();
    await store.save({ ...aProject(story(beat())), title: 'The Ferryman' });
    store.did.length = 0;

    const opening = await openTheShownProject(
      snowflakeExtended,
      store,
      async () => ({ kind: 'missing' as const }),
      ids(),
      timer,
    );

    expect(opening?.opened.title).toBe('The Ferryman');
    expect(store.did).toEqual(['load']);
  });
});

describe('a project another window has taken', () => {
  const watchingForFailedWrites = (opened: OpenProject) => {
    const failed = vi.fn();
    opened.watchWrites({ failed, wroteAgain: () => undefined });
    return failed;
  };

  it('writes no file and says nothing about a failed write once the window is told', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const store = aStoreAnotherWindowCanTake();
    const opened = await aProjectInItsFolder(store, folder, timer);
    const failed = watchingForFailedWrites(opened);
    await opened.elaborate(opened.root.id, theSummaryFacet, 'Maren rows out');
    const written = folder.writes.length;
    const saves = store.saves();

    await store.claim('The Ferryman');
    await opened.taken;
    timer.advance(10000);
    await opened.settled();

    expect(folder.writes).toHaveLength(written);
    expect(store.saves()).toBe(saves);
    expect(failed).not.toHaveBeenCalled();
  });

  it('writes no file and says nothing about a failed write when only a refused save tells it', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const store = aStoreAnotherWindowCanTake();
    const opened = await aProjectInItsFolder(store, folder, timer);
    const failed = watchingForFailedWrites(opened);
    const written = folder.writes.length;

    store.refuseSaves();
    await opened.elaborate(opened.root.id, theSummaryFacet, 'Maren rows out');
    await opened.taken;
    timer.advance(10000);
    await opened.settled();

    expect(folder.writes).toHaveLength(written);
    expect(failed).not.toHaveBeenCalled();
  });

  it('writes no file and says nothing about a failed write when the refused save is the one made before a due file write', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const store = aStoreAnotherWindowCanTake();
    const opened = await aProjectInItsFolder(store, folder, timer);
    const failed = watchingForFailedWrites(opened);
    await opened.elaborate(opened.root.id, theSummaryFacet, 'Maren rows out');
    const written = folder.writes.length;

    store.refuseSaves();
    timer.advance(10000);
    await opened.settled();
    const refused = store.saves();

    timer.advance(10000);
    await opened.settled();

    expect(folder.writes).toHaveLength(written);
    expect(store.saves()).toBe(refused);
    expect(failed).not.toHaveBeenCalled();
  });

  it('raises nothing when the writer types or adds a piece in the window it was taken from', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const store = aStoreAnotherWindowCanTake();
    const opened = await aProjectInItsFolder(store, folder, timer);

    store.refuseSaves();
    await opened.elaborate(opened.root.id, theSummaryFacet, 'Maren rows out');
    await opened.taken;

    await expect(
      opened.elaborate(opened.root.id, theSummaryFacet, 'Ilse walks inland'),
    ).resolves.toBeUndefined();
    await expect(opened.branch(opened.root.id)).resolves.toBeDefined();
  });

  it('saves nothing typed after it is told, and writes no file into a folder connected after that', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const store = aStoreAnotherWindowCanTake();
    const opened = await aProjectInItsFolder(store, folder, timer);
    await store.claim('The Ferryman');
    await opened.taken;
    const saves = store.saves();
    const connectedAfterwards = aFakeFolder(timer);

    await opened.elaborate(opened.root.id, theSummaryFacet, 'Maren rows out');
    opened.connect(connectedAfterwards.folder);
    timer.advance(10000);
    await opened.settled();

    expect(store.saves()).toBe(saves);
    expect(connectedAfterwards.writes).toHaveLength(0);
  });

  it('writes in the window that takes over the piece the older one had not yet written', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const store = aStoreAnotherWindowCanTake();
    const first = await aProjectInItsFolder(store, folder, timer);
    await first.elaborate(first.root.id, theSummaryFacet, 'Maren rows out');

    const second = await theCopyOpenedAgain(store, folder, timer);
    timer.advance(10000);
    await second.settled();

    expect(folder.files.get('story/The story.md')).toContain('Maren rows out');
    expect(folder.writes.map(({ piece }) => piece.stem)).toEqual(['The story']);
  });
});
