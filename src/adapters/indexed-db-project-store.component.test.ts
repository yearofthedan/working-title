import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { elaborate, newProject, type Project } from '../domain/project';
import { snowflakeExtended } from '../methods/snowflake-extended';
import { ids } from '../test-helpers/seed/ids';
import { projectStore } from './indexed-db-project-store';

const oldKey = 'working-title:project';
const databaseName = 'working-title:projects';
const claimsChannel = 'working-title:projects-claimed';
const summary = snowflakeExtended.rootDefinition.facets[0]?.id ?? '';
const listLine =
  snowflakeExtended.rootDefinition.childDefinition?.childDefinition?.facets[0]?.id ?? '';

const settling = async (request: IDBRequest): Promise<void> => {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  request.onsuccess = () => resolve();
  request.onerror = () => reject(request.error ?? new Error('IndexedDB refused the request'));
  await promise;
};

beforeEach(async () => {
  localStorage.removeItem(oldKey);
  sessionStorage.clear();
  await settling(indexedDB.deleteDatabase(databaseName));
});

afterEach(() => {
  vi.restoreAllMocks();
});

const aProjectIn = (folder: string, sentence = ''): Project => ({
  ...elaborate(newProject(snowflakeExtended, ids(), folder), 'id-1', summary, sentence),
  folder,
});

const sentenceOf = (project: Project | undefined): string | undefined =>
  project?.pieces[0]?.facets[summary];

const aProjectWithNoFolder = JSON.stringify(newProject(snowflakeExtended, ids(), 'The Ferryman'));

const aWindowsStorage = (): Pick<Storage, 'getItem' | 'setItem'> => {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
};

const aStoreInItsOwnWindow = () => projectStore(localStorage, indexedDB, aWindowsStorage());

const resolvedBy = (one: Promise<void>): (() => boolean) => {
  let done = false;
  void one.then(() => {
    done = true;
  });
  return () => done;
};

const keptOutsideTheStore = async (value: unknown, folder: string): Promise<void> => {
  const request = indexedDB.open(databaseName);
  await settling(request);
  const database = request.result;
  const [name = ''] = database.objectStoreNames;
  await settling(database.transaction(name, 'readwrite').objectStore(name).put(value, folder));
  database.close();
};

const everyPutIsUndone = (): void => {
  vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (
    this: IDBObjectStore,
    value: unknown,
    key?: IDBValidKey,
  ) {
    const request = this.add(value, key);
    this.add(value, key);
    return request;
  });
};

const anIndexedDBThatRefuses: IDBFactory = {
  cmp: () => 0,
  databases: async () => [],
  deleteDatabase: () => {
    throw new Error('this browser has no IndexedDB');
  },
  open: () => {
    throw new Error('this browser has no IndexedDB');
  },
};

const anIndexedDBBlockedByAnotherTab: IDBFactory = {
  cmp: (one, other) => indexedDB.cmp(one, other),
  databases: () => indexedDB.databases(),
  deleteDatabase: (name) => indexedDB.deleteDatabase(name),
  open: (name, version) => {
    const request = indexedDB.open(name, version);
    queueMicrotask(() =>
      request.dispatchEvent(new IDBVersionChangeEvent('blocked', { oldVersion: 0 })),
    );
    return request;
  },
};

const longSentences = import.meta.glob<string>('/scripts/_screenshot-long-sentences.json', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const eightScenes = import.meta.glob<string>('/scripts/_screenshot-eight-scenes.json', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const projectIn = (files: Record<string, string>): string => {
  const [raw] = Object.values(files);
  const state: {
    origins: { localStorage: { name: string; value: string }[] }[];
  } = JSON.parse(String(raw));
  return (
    state.origins.flatMap(({ localStorage: items }) => items).find(({ name }) => name === oldKey)
      ?.value ?? ''
  );
};

describe('the copies the browser keeps of the writer’s projects', () => {
  it('keeps each project under its folder, one apart from another', async () => {
    await projectStore().save(aProjectIn('The Ferryman', 'Maren rows out'));
    await projectStore().save(aProjectIn('Salt Road', 'Ilse walks inland'));

    const store = projectStore();
    expect(sentenceOf(await store.copyOf('The Ferryman'))).toBe('Maren rows out');
    expect(sentenceOf(await store.copyOf('Salt Road'))).toBe('Ilse walks inland');
    expect(await store.copyOf('The Lighthouse')).toBeUndefined();
  });

  it.each([
    [
      'line breaks, quotes and non-Latin characters',
      '«Начало» — it\'s "hers"\nand so it goes\n\n終わり',
    ],
    ['nothing at all', ''],
  ])('reads back %s unchanged, over what was there', async (_, text) => {
    const store = projectStore();
    await store.save(aProjectIn('The Ferryman', 'Maren rows out'));
    await store.save(aProjectIn('The Ferryman', text));

    expect(sentenceOf(await store.copyOf('The Ferryman'))).toBe(text);
  });

  it('keeps the last of several saves made without waiting', async () => {
    const store = projectStore();

    await Promise.all(
      ['M', 'Ma', 'Mar'].map((text) => store.save(aProjectIn('The Ferryman', text))),
    );

    expect(sentenceOf(await store.copyOf('The Ferryman'))).toBe('Mar');
  });

  it('lists every copy by its title and its folder', async () => {
    const store = projectStore();
    await store.save({ ...aProjectIn('The Ferryman 2'), title: 'The Ferryman' });
    await store.save(aProjectIn('Salt Road'));
    await store.show('Salt Road');

    expect(await store.copies()).toEqual([
      { title: 'Salt Road', name: 'Salt Road' },
      { title: 'The Ferryman', name: 'The Ferryman 2' },
    ]);
  });

  it('holds nothing where nothing was saved', async () => {
    const store = projectStore();

    expect(await store.load()).toBeUndefined();
    expect(await store.copies()).toEqual([]);
  });

  it('refuses a project with no folder to keep it under', async () => {
    await expect(
      projectStore().save(newProject(snowflakeExtended, ids(), 'The Ferryman')),
    ).rejects.toThrow('has no folder');
  });

  it('passes over a copy that is not a project, and still gives the others', async () => {
    const store = projectStore();
    await store.save(aProjectIn('Salt Road'));
    await keptOutsideTheStore({ method: 'm', version: 1, root: {} }, 'The Ferryman');
    await store.show('The Ferryman');

    expect(await store.copyOf('The Ferryman')).toBeUndefined();
    expect(await store.load()).toBeUndefined();
    expect(await store.copies()).toEqual([{ title: 'Salt Road', name: 'Salt Road' }]);
  });
});

describe('the project on screen', () => {
  it('is the one last shown, as it was last saved', async () => {
    const store = projectStore();
    await store.save(aProjectIn('The Ferryman'));
    await store.save(aProjectIn('Salt Road'));
    await store.show('Salt Road');
    await store.show('The Ferryman');
    await store.save(aProjectIn('The Ferryman', 'Maren rows out'));

    expect(sentenceOf(await projectStore().load())).toBe('Maren rows out');
  });

  it('is none until one is shown', async () => {
    const store = projectStore();
    await store.save(aProjectIn('The Ferryman'));

    expect(await store.load()).toBeUndefined();
  });

  it('is none once it is closed, though it is saved again after', async () => {
    const store = projectStore();
    await store.save(aProjectIn('The Ferryman'));
    await store.show('The Ferryman');

    await store.close();
    await store.save(aProjectIn('The Ferryman', 'Maren rows out'));

    expect(await projectStore().load()).toBeUndefined();
    expect(sentenceOf(await store.copyOf('The Ferryman'))).toBe('Maren rows out');
  });

  it('is the one this window last showed, though another window has shown a different one since', async () => {
    const one = projectStore();
    await one.save(aProjectIn('The Ferryman', 'Maren rows out'));
    await one.save(aProjectIn('Salt Road', 'Ilse walks inland'));
    const another = projectStore(localStorage, indexedDB, aWindowsStorage());

    await one.show('The Ferryman');
    await another.show('Salt Road');

    expect(sentenceOf(await projectStore().load())).toBe('Maren rows out');
  });

  it('is none once this window closes it, though another window then shows a project', async () => {
    const remembered = aWindowsStorage();
    const reloaded = projectStore(localStorage, indexedDB, remembered);
    const another = projectStore(localStorage, indexedDB, aWindowsStorage());
    const one = projectStore();

    await one.save(aProjectIn('The Ferryman', 'Maren rows out'));
    await one.save(aProjectIn('Salt Road', 'Ilse walks inland'));

    await reloaded.show('The Ferryman');
    await reloaded.close();
    await another.show('Salt Road');

    expect(await projectStore(localStorage, indexedDB, remembered).load()).toBeUndefined();
  });

  it('is still none where this window’s first load found none, though another window has shown one since', async () => {
    const remembered = aWindowsStorage();
    const reloaded = projectStore(localStorage, indexedDB, remembered);
    const openedAgain = projectStore(localStorage, indexedDB, remembered);
    const one = projectStore();

    await one.save(aProjectIn('Salt Road', 'Ilse walks inland'));

    expect(await reloaded.load()).toBeUndefined();
    await one.show('Salt Road');

    expect(await openedAgain.load()).toBeUndefined();
  });

  it('is still none where a load found no copy of the project this window last showed, though one is saved since', async () => {
    const remembered = aWindowsStorage();
    const store = projectStore(localStorage, indexedDB, remembered);
    await store.show('The Ferryman');

    expect(await store.load()).toBeUndefined();

    await projectStore().save(aProjectIn('The Ferryman', 'Maren rows out'));

    expect(await store.load()).toBeUndefined();
  });

  it('is still none where this window’s first load found an unreadable copy of the project another window last showed, though a readable one is saved since', async () => {
    const remembered = aWindowsStorage();
    const one = projectStore();
    await one.save(aProjectIn('Salt Road', 'Ilse walks inland'));
    await keptOutsideTheStore({ method: 'm', version: 1, root: {} }, 'The Ferryman');
    await one.show('The Ferryman');

    expect(await projectStore(localStorage, indexedDB, remembered).load()).toBeUndefined();

    await projectStore().save(aProjectIn('The Ferryman', 'Maren rows out'));

    expect(await projectStore(localStorage, indexedDB, remembered).load()).toBeUndefined();
  });

  it('is the one another window had last shown at this window’s first load, though a different one has been shown in another window since', async () => {
    const remembered = aWindowsStorage();
    const one = projectStore();
    await one.save(aProjectIn('The Ferryman', 'Maren rows out'));
    await one.save(aProjectIn('Salt Road', 'Ilse walks inland'));
    await one.show('The Ferryman');

    expect(sentenceOf(await projectStore(localStorage, indexedDB, remembered).load())).toBe(
      'Maren rows out',
    );

    await projectStore(localStorage, indexedDB, aWindowsStorage()).show('Salt Road');

    expect(sentenceOf(await projectStore(localStorage, indexedDB, remembered).load())).toBe(
      'Maren rows out',
    );
  });

  it('is the one carried over from an older version, though an earlier load in this window found none', async () => {
    const carried = aProjectIn('Salt Road', 'Ilse walks inland');
    const remembered = aWindowsStorage();
    const store = projectStore(localStorage, indexedDB, remembered);

    expect(await store.load()).toBeUndefined();

    localStorage.setItem(oldKey, JSON.stringify(carried));
    await projectStore(localStorage, indexedDB, remembered).load();

    expect(sentenceOf(await store.load())).toBe('Ilse walks inland');
  });
});

describe('a browser that will not keep a copy', () => {
  it('keeps the next save after the database was deleted under it', async () => {
    const store = projectStore();
    await store.save(aProjectIn('The Ferryman'));
    await settling(indexedDB.deleteDatabase(databaseName));

    await store.save(aProjectIn('Salt Road'));

    expect(await store.copies()).toEqual([{ title: 'Salt Road', name: 'Salt Road' }]);
  });

  it('refuses the save when what was put is undone, with or without a claim on the folder', async () => {
    const claimed = aStoreInItsOwnWindow();
    await claimed.claim('The Ferryman');
    everyPutIsUndone();

    await expect(projectStore().save(aProjectIn('Salt Road'))).rejects.toThrow();
    const failure = await claimed.save(aProjectIn('The Ferryman')).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(Error);
    expect(claimed.refusedTheSave(failure)).toBe(false);
  });

  it('refuses every call when IndexedDB will not open', async () => {
    const store = projectStore(localStorage, anIndexedDBThatRefuses);

    await expect(store.save(aProjectIn('The Ferryman'))).rejects.toThrow('no IndexedDB');
    await expect(store.copyOf('The Ferryman')).rejects.toThrow('no IndexedDB');
  });

  it('refuses the save when another tab blocks the database, and holds nothing open after', async () => {
    const store = projectStore(localStorage, anIndexedDBBlockedByAnotherTab);

    await expect(store.save(aProjectIn('The Ferryman'))).rejects.toThrow('another tab');

    await settling(indexedDB.deleteDatabase(databaseName));
    expect((await indexedDB.databases()).map(({ name }) => name)).not.toContain(databaseName);
  });
});

describe('the one copy older versions kept in localStorage', () => {
  it('moves under its folder, on screen, and leaves localStorage', async () => {
    localStorage.setItem(oldKey, JSON.stringify(aProjectIn('The Ferryman', 'Maren rows out')));

    const store = projectStore();

    expect(sentenceOf(await store.load())).toBe('Maren rows out');
    expect(await store.copies()).toEqual([{ title: 'The Ferryman', name: 'The Ferryman' }]);
    expect(localStorage.getItem(oldKey)).toBeNull();
  });

  it('moves once, before whatever is asked of the store at the same time', async () => {
    localStorage.setItem(oldKey, JSON.stringify(aProjectIn('The Ferryman', 'Maren rows out')));
    const store = projectStore();

    const [, listed, shown] = await Promise.all([
      store.save(aProjectIn('The Ferryman', 'Maren rows back')),
      store.copies(),
      store.load(),
    ]);

    expect(listed).toEqual([{ title: 'The Ferryman', name: 'The Ferryman' }]);
    expect(sentenceOf(shown)).toBe('Maren rows back');
  });

  it('stays in localStorage where a copy is already kept under its folder, and changes nothing', async () => {
    const stored = JSON.stringify(aProjectIn('The Ferryman', 'Maren rows out'));
    await projectStore().save(aProjectIn('The Ferryman', 'Maren rows back'));
    localStorage.setItem(oldKey, stored);
    const store = projectStore();

    expect(sentenceOf(await store.copyOf('The Ferryman'))).toBe('Maren rows back');
    expect(await store.load()).toBeUndefined();
    expect(localStorage.getItem(oldKey)).toBe(stored);
  });

  it('takes the place of a copy under its folder that is not a project', async () => {
    await projectStore().save(aProjectIn('The Ferryman'));
    await keptOutsideTheStore({ method: 'm', version: 1, root: {} }, 'The Ferryman');
    localStorage.setItem(oldKey, JSON.stringify(aProjectIn('The Ferryman', 'Maren rows out')));

    expect(sentenceOf(await projectStore().load())).toBe('Maren rows out');
  });

  it('stays in localStorage when the move is undone, and moves the next time the app opens', async () => {
    const stored = JSON.stringify(aProjectIn('The Ferryman', 'Maren rows out'));
    localStorage.setItem(oldKey, stored);
    everyPutIsUndone();
    const store = projectStore();

    await expect(store.load()).rejects.toThrow();
    await expect(store.copies()).rejects.toThrow();
    expect(localStorage.getItem(oldKey)).toBe(stored);

    vi.restoreAllMocks();
    expect(sentenceOf(await projectStore().load())).toBe('Maren rows out');
  });

  it.each([
    ['a project with no folder', aProjectWithNoFolder],
    ['text that is not JSON', '{not json'],
    [
      'a save in the root shape',
      '{"method":"m","version":1,"folder":"The Ferryman","root":{"definition":"root"}}',
    ],
  ])('leaves %s where it is, unlisted, after other projects are saved', async (_, stored) => {
    localStorage.setItem(oldKey, stored);
    const store = projectStore();

    expect(await store.load()).toBeUndefined();
    await store.save(aProjectIn('Salt Road'));

    expect(await store.copies()).toEqual([{ title: 'Salt Road', name: 'Salt Road' }]);
    expect(localStorage.getItem(oldKey)).toBe(stored);
  });

  it('opens the project the screenshots load, its story, Beat 2 and a scene holding long sentences', async () => {
    localStorage.setItem(oldKey, projectIn(longSentences));

    const project = await projectStore().load();
    const story = project?.pieces.find(({ parent }) => parent === null);
    const beats = project?.pieces.filter(({ parent }) => parent === story?.id) ?? [];
    const beat2 = beats.find(({ order }) => order === 1);
    const scenes = project?.pieces.filter(({ parent }) => parent === beat2?.id) ?? [];

    expect(project?.pieces).toHaveLength(8);
    expect((story?.facets[summary] ?? '').length).toBeGreaterThanOrEqual(150);
    expect((beat2?.facets[summary] ?? '').length).toBeGreaterThanOrEqual(150);
    expect((scenes[0]?.facets[listLine] ?? '').length).toBeGreaterThanOrEqual(150);
    expect(scenes[1]?.facets[listLine] ?? '').toBe('');
    expect(
      beats.filter(({ order }) => order !== 1).every(({ facets }) => facets[summary] === ''),
    ).toBe(true);
  });

  it('opens the eight-scenes screenshot project, its eight scenes under its fourth beat', async () => {
    localStorage.setItem(oldKey, projectIn(eightScenes));

    const project = await projectStore().load();
    const story = project?.pieces.find(({ parent }) => parent === null);
    const beats = project?.pieces.filter(({ parent }) => parent === story?.id) ?? [];
    const beat4 = beats.find(({ order }) => order === 3);
    const scenes = project?.pieces.filter(({ parent }) => parent === beat4?.id) ?? [];

    expect(beats).toHaveLength(5);
    expect((beat4?.facets[summary] ?? '').length).toBeGreaterThanOrEqual(150);
    expect(scenes.map(({ order }) => order)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(scenes.filter(({ facets }) => (facets[listLine] ?? '').length >= 150)).toHaveLength(1);
    expect((scenes[1]?.facets[listLine] ?? '').length).toBeGreaterThanOrEqual(150);
  });
});

describe('a window’s claim on a folder', () => {
  it('refuses a save from a window whose claim was taken, keeping what was there', async () => {
    const one = aStoreInItsOwnWindow();
    const another = aStoreInItsOwnWindow();
    await one.save(aProjectIn('The Ferryman', 'Maren rows out'));
    await one.claim('The Ferryman');
    await another.claim('The Ferryman');

    const failure = await one
      .save(aProjectIn('The Ferryman', 'Ilse walks inland'))
      .catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(Error);
    expect(one.refusedTheSave(failure)).toBe(true);
    expect(sentenceOf(await another.copyOf('The Ferryman'))).toBe('Maren rows out');
  });

  it('keeps a claim when a save fails for a reason other than another window’s claim', async () => {
    const store = aStoreInItsOwnWindow();
    const claim = await store.claim('The Ferryman');
    const wasTold = resolvedBy(claim.taken);
    vi.spyOn(IDBTransaction.prototype, 'commit').mockImplementation(function (
      this: IDBTransaction,
    ) {
      this.abort();
    });

    const failure = await store
      .save(aProjectIn('The Ferryman', 'Maren rows out'))
      .catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(Error);
    expect(store.refusedTheSave(failure)).toBe(false);
    expect(wasTold()).toBe(false);
  });

  it('tells the earlier claim it was taken, and neither the later claim nor one on another folder', async () => {
    const one = aStoreInItsOwnWindow();
    const another = aStoreInItsOwnWindow();
    const first = await one.claim('The Ferryman');
    const second = await another.claim('The Ferryman');
    const elsewhere = await another.claim('Salt Road');
    const wasTold = resolvedBy(first.taken);
    const wasNotTold = resolvedBy(second.taken);
    const elsewhereNotTold = resolvedBy(elsewhere.taken);

    await vi.waitFor(() => expect(wasTold()).toBe(true));

    expect(wasNotTold()).toBe(false);
    expect(elsewhereNotTold()).toBe(false);
  });

  it('keeps a claim when a message names its folder but no other window has claimed it', async () => {
    const store = aStoreInItsOwnWindow();
    const claim = await store.claim('The Harbour');
    const wasTold = resolvedBy(claim.taken);
    let readsOfTheHolder = 0;
    const getTheValue = Reflect.get(IDBObjectStore.prototype, 'get');
    vi.spyOn(IDBObjectStore.prototype, 'get').mockImplementation(function (
      this: IDBObjectStore,
      key: IDBValidKey | IDBKeyRange,
    ) {
      if (Array.isArray(key) && key[0] === 'holder' && key[1] === 'The Harbour') {
        readsOfTheHolder += 1;
      }
      return getTheValue.call(this, key);
    });

    const channel = new BroadcastChannel(claimsChannel);
    channel.postMessage('The Harbour');
    await vi.waitFor(() => expect(readsOfTheHolder).toBe(1));
    channel.close();

    expect(wasTold()).toBe(false);
  });

  it('commits a save under a claim without waiting for a request to answer', async () => {
    const store = aStoreInItsOwnWindow();
    await store.claim('The Ferryman');
    const inOrder: string[] = [];
    const putTheValue = Reflect.get(IDBObjectStore.prototype, 'put');
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (
      this: IDBObjectStore,
      value: unknown,
      key?: IDBValidKey,
    ) {
      inOrder.push('put');
      const request: IDBRequest = putTheValue.call(this, value, key);
      request.addEventListener('success', () => inOrder.push('answered'), { once: true });
      return request;
    });
    const commitTheTransaction = Reflect.get(IDBTransaction.prototype, 'commit');
    vi.spyOn(IDBTransaction.prototype, 'commit').mockImplementation(function (
      this: IDBTransaction,
    ) {
      inOrder.push('commit');
      commitTheTransaction.call(this);
    });

    await store.save(aProjectIn('The Ferryman', 'Maren rows out'));

    expect(inOrder).toEqual(['put', 'commit', 'answered']);
  });

  it('lets a window save after claiming the same folder again', async () => {
    const store = aStoreInItsOwnWindow();
    await store.claim('The Ferryman');
    await store.claim('The Ferryman');

    await store.save(aProjectIn('The Ferryman', 'Maren rows out'));

    expect(sentenceOf(await store.copyOf('The Ferryman'))).toBe('Maren rows out');
  });

  it('reads the copy with every save that resolved before the claim', async () => {
    const one = aStoreInItsOwnWindow();
    const another = aStoreInItsOwnWindow();
    await one.claim('The Ferryman');
    await one.save(aProjectIn('The Ferryman', 'Maren rows out'));

    await another.claim('The Ferryman');

    expect(sentenceOf(await another.copyOf('The Ferryman'))).toBe('Maren rows out');
  });

  it('keeps the last of several saves made under a claim without waiting', async () => {
    const store = aStoreInItsOwnWindow();
    await store.claim('The Ferryman');

    await Promise.all(
      ['M', 'Ma', 'Mar'].map((text) => store.save(aProjectIn('The Ferryman', text))),
    );

    expect(sentenceOf(await store.copyOf('The Ferryman'))).toBe('Mar');
  });

  it('lists the projects the browser keeps, and not the claims beside them', async () => {
    const store = aStoreInItsOwnWindow();
    await store.claim('Salt Road');
    await store.save(aProjectIn('The Ferryman'));
    await store.claim('The Lighthouse');

    expect(await store.copies()).toEqual([{ title: 'The Ferryman', name: 'The Ferryman' }]);
  });
});
