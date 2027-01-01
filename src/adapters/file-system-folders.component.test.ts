import { describe, expect, it } from 'vite-plus/test';
import { snowflakeExtended } from '../methods/snowflake-extended';
import type { Project } from '../domain/project';
import {
  FolderFileNotOurs,
  type HeldFolder,
  type HeldProjectsFolder,
  type PieceDocument,
  type ProjectsFolder,
} from '../ports/projects-folder';
import { digestOf, pieceFileText } from '../ports/piece-file';
import {
  aChosenFolderAt,
  anEmptyFolderNamed,
  aPickerGivingWhatIsStaged,
  theFolderAt,
} from '../test-helpers/folders/folders';
import { aHandleStore } from '../test-helpers/folders/handles';
import {
  fileSystemFolders,
  heldProjectFolder,
  heldProjectsFolder,
  type DirectoryPicker,
} from './file-system-folders';

const theFolderOnDisk = 'a folder on disk';

const titlesOf = async (folder: ProjectsFolder): Promise<readonly string[]> =>
  (await folder.projects()).map(({ title }) => title);

const aBeat = (over: Partial<PieceDocument> = {}): PieceDocument => ({
  directory: 'beat',
  stem: 'Beat 2',
  id: 'a beat',
  definition: 'beat',
  parent: 'the story',
  order: 2,
  facets: [{ label: 'One-sentence summary', text: '' }],
  ...over,
});

const theBeatFileIn = async (projects: FileSystemDirectoryHandle): Promise<string> => {
  const beat = await (await projects.getDirectoryHandle('The Ferryman')).getDirectoryHandle('beat');
  return await (await (await beat.getFileHandle('Beat 2.md')).getFile()).text();
};

const theWriterWroteTheBeat = async (projects: FileSystemDirectoryHandle): Promise<void> => {
  const project = await projects.getDirectoryHandle('The Ferryman');
  const beat = await project.getDirectoryHandle('beat', { create: true });
  const writable = await (await beat.getFileHandle('Beat 2.md', { create: true })).createWritable();
  await writable.write('the writer’s own text');
  await writable.close();
};

const entryNamesIn = async (folder: FileSystemDirectoryHandle): Promise<string[]> => {
  const names: string[] = [];
  for await (const entry of folder.values()) names.push(entry.name);
  return names.sort();
};

const whatStandsIn = async (project: FileSystemDirectoryHandle): Promise<readonly string[]> => {
  const stands: string[] = [];
  for await (const entry of project.values()) stands.push(`${entry.kind} ${entry.name}`);
  return stands.sort();
};

const projectFileIn = async (
  projects: FileSystemDirectoryHandle,
  name: string,
): Promise<string> => {
  const project = await projects.getDirectoryHandle(name);
  const file = await project.getFileHandle('project.md');
  return await (await file.getFile()).text();
};

const writingIn = async (
  folder: FileSystemDirectoryHandle,
  name: string,
  text: string,
): Promise<void> => {
  const writable = await (await folder.getFileHandle(name, { create: true })).createWritable();
  await writable.write(text);
  await writable.close();
};

const writingBytesIn = async (
  folder: FileSystemDirectoryHandle,
  name: string,
  bytes: Uint8Array<ArrayBuffer>,
): Promise<void> => {
  const writable = await (await folder.getFileHandle(name, { create: true })).createWritable();
  await writable.write(bytes);
  await writable.close();
};

describe('choosing where projects are kept', () => {
  it('gives the folder the picker returns, named as it is', async () => {
    await anEmptyFolderNamed(theFolderOnDisk);

    const chosen = await aChosenFolderAt(theFolderOnDisk);

    expect(chosen.name).toBe(theFolderOnDisk);
  });

  it('asks the picker for a folder the app may write in', async () => {
    const asked: unknown[] = [];
    const picker: DirectoryPicker = {
      showDirectoryPicker: async (options) => {
        asked.push(options);
        return await anEmptyFolderNamed(theFolderOnDisk);
      },
    };

    await fileSystemFolders(snowflakeExtended, picker).choose();

    expect(asked).toEqual([{ mode: 'readwrite' }]);
  });

  it('refuses where the browser has no folder picker', async () => {
    await expect(fileSystemFolders(snowflakeExtended, {}).choose()).rejects.toThrow(
      'this browser has no folder picker',
    );
  });

  it('gives nothing where the writer cancels the picker', async () => {
    const cancelled: DirectoryPicker = {
      showDirectoryPicker: async () => {
        throw new DOMException('the writer cancelled', 'AbortError');
      },
    };

    expect(await fileSystemFolders(snowflakeExtended, cancelled).choose()).toBeUndefined();
  });

  it('refuses to read a picker that failed for another reason as a cancel', async () => {
    const refused: DirectoryPicker = {
      showDirectoryPicker: async () => {
        throw new DOMException('the writer did not allow it', 'NotAllowedError');
      },
    };

    await expect(fileSystemFolders(snowflakeExtended, refused).choose()).rejects.toThrow(
      'the writer did not allow it',
    );
  });
});

describe('a free name for a project in the projects folder', () => {
  it('is the name itself where nothing holds it, " 2" where that is taken, and " 3" where both are', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const chosen = await aChosenFolderAt(theFolderOnDisk);

    expect(await chosen.freeNameFor('The Ferryman')).toBe('The Ferryman');
    await onDisk.getDirectoryHandle('The Ferryman', { create: true });
    expect(await chosen.freeNameFor('The Ferryman')).toBe('The Ferryman 2');
    await onDisk.getDirectoryHandle('The Ferryman 2', { create: true });
    expect(await chosen.freeNameFor('The Ferryman')).toBe('The Ferryman 3');
  });

  it.each([
    ['its case alone', 'The Ferryman', 'the ferryman'],
    ['the case of letters outside ASCII', '«Начало»', '«начало»'],
  ])(
    'counts a name as taken where an entry differs by %s, since macOS and Windows disks ignore case',
    async (_, taken, title) => {
      const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
      await onDisk.getDirectoryHandle(taken, { create: true });

      expect(await (await aChosenFolderAt(theFolderOnDisk)).freeNameFor(title)).toBe(`${title} 2`);
    },
  );

  it('is the folder name for the title, not the title itself', async () => {
    await anEmptyFolderNamed(theFolderOnDisk);

    const chosen = await aChosenFolderAt(theFolderOnDisk);

    expect(await chosen.freeNameFor('Salt/Year')).toBe('Salt Year');
  });

  it('counts a file holding the name as taken', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const chosen = await aChosenFolderAt(theFolderOnDisk);
    await writingIn(onDisk, 'The Ferryman', '');

    expect(await chosen.freeNameFor('The Ferryman')).toBe('The Ferryman 2');
    await chosen.start('The Ferryman');
    expect(await entryNamesIn(onDisk)).toEqual(['The Ferryman', 'The Ferryman 2']);
  });
});

describe('a folder name the browser keeps a project under', () => {
  const chosenBesideKept = async (...kept: readonly string[]): Promise<ProjectsFolder> => {
    await anEmptyFolderNamed(theFolderOnDisk);
    const chosen = await fileSystemFolders(
      snowflakeExtended,
      aPickerGivingWhatIsStaged(() => [theFolderOnDisk]),
      async () => kept,
    ).choose();
    if (chosen === undefined) throw new Error('the picker gave nothing');
    return chosen;
  };

  it('is not given to a new project, though no folder holds it', async () => {
    const chosen = await chosenBesideKept('The Ferryman');

    expect(await chosen.freeNameFor('The Ferryman')).toBe('The Ferryman 2');
    expect((await chosen.start('The Ferryman')).name).toBe('The Ferryman 2');
    expect(await entryNamesIn(await theFolderAt([theFolderOnDisk]))).toEqual(['The Ferryman 2']);
  });

  it('counts as taken though it differs in case', async () => {
    const chosen = await chosenBesideKept('the ferryman');

    expect(await chosen.freeNameFor('The Ferryman')).toBe('The Ferryman 2');
  });
});

describe('starting a project in the projects folder', () => {
  it('makes the project’s folder under the title and writes project.md holding the title, the method and the version', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const chosen = await aChosenFolderAt(theFolderOnDisk);

    await chosen.start('The Ferryman');

    expect(await entryNamesIn(onDisk)).toEqual(['The Ferryman']);
    expect(await projectFileIn(onDisk, 'The Ferryman')).toBe(
      '---\ntitle: "The Ferryman"\nmethod: snowflake-extended\nversion: 2\n---\n',
    );
  });

  it('makes the folder "Untitled project" holding an empty title where the writer gave none', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const chosen = await aChosenFolderAt(theFolderOnDisk);

    await chosen.start('');

    expect(await entryNamesIn(onDisk)).toEqual(['Untitled project']);
    expect(await projectFileIn(onDisk, 'Untitled project')).toBe(
      '---\ntitle: ""\nmethod: snowflake-extended\nversion: 2\n---\n',
    );
  });

  it.each([
    ['The Ferryman', ['The Ferryman', 'The Ferryman 2']],
    ['the ferryman', ['The Ferryman', 'the ferryman 2']],
  ])(
    'makes its folder beside a project named %s, leaving that project’s file as it was',
    async (title, names) => {
      const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
      const chosen = await aChosenFolderAt(theFolderOnDisk);
      const taken = await onDisk.getDirectoryHandle('The Ferryman', { create: true });
      await writingIn(taken, 'project.md', '---\ntitle: "The Ferryman"\n---\n');

      await chosen.start(title);

      expect(await entryNamesIn(onDisk)).toEqual(names);
      expect(await projectFileIn(onDisk, 'The Ferryman')).toBe('---\ntitle: "The Ferryman"\n---\n');
    },
  );

  it.each([
    ['the name itself where nothing holds it', [], 'The Ferryman'],
    ['" 2" where the name is held', ['The Ferryman'], 'The Ferryman 2'],
    [
      '" 2" where an entry holds the name in another case alone',
      ['the ferryman'],
      'The Ferryman 2',
    ],
  ])('gives the name of the folder it made, %s', async (_, taken, made) => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    for (const name of taken) await onDisk.getDirectoryHandle(name, { create: true });

    expect((await (await aChosenFolderAt(theFolderOnDisk)).start('The Ferryman')).name).toBe(made);
  });
});

describe('writing a piece into the project’s folder', () => {
  it('makes the piece’s folder and writes its file under the piece’s stem', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const { folder } = await (await aChosenFolderAt(theFolderOnDisk)).start('The Ferryman');

    const written = await folder.write(aBeat(), []);

    expect(await theBeatFileIn(onDisk)).toBe(pieceFileText(aBeat()));
    expect(written).toBe(await digestOf(pieceFileText(aBeat())));
    expect(await entryNamesIn(await onDisk.getDirectoryHandle('The Ferryman'))).toEqual([
      'beat',
      'project.md',
    ]);
  });

  it('replaces a file whose text the app wrote, and gives the digest of the text the file holds now', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const { folder } = await (await aChosenFolderAt(theFolderOnDisk)).start('The Ferryman');
    const written = await folder.write(aBeat(), []);
    const pending = await digestOf('text the app recorded as pending');

    const changed = await folder.write(aBeat({ order: 3 }), [written, pending]);

    expect(changed).not.toBe(written);
    expect(await digestOf(await theBeatFileIn(onDisk))).toBe(changed);
  });

  it('replaces a file holding the text the app recorded as pending', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const { folder } = await (await aChosenFolderAt(theFolderOnDisk)).start('The Ferryman');
    const pending = await folder.write(aBeat(), []);
    const written = await digestOf('text the app wrote before that');

    const changed = await folder.write(aBeat({ order: 3 }), [written, pending]);

    expect(await digestOf(await theBeatFileIn(onDisk))).toBe(changed);
  });

  it('refuses a file whose text the app did not write, and leaves it alone', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const { folder } = await (await aChosenFolderAt(theFolderOnDisk)).start('The Ferryman');
    await theWriterWroteTheBeat(onDisk);

    await expect(
      folder.write(aBeat(), [
        await digestOf('text the app wrote elsewhere'),
        await digestOf('text the app was about to write elsewhere'),
      ]),
    ).rejects.toBeInstanceOf(FolderFileNotOurs);

    expect(await theBeatFileIn(onDisk)).toBe('the writer’s own text');
  });

  it('refuses a file when the app holds no digest of text it wrote', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const { folder } = await (await aChosenFolderAt(theFolderOnDisk)).start('The Ferryman');
    await theWriterWroteTheBeat(onDisk);

    await expect(folder.write(aBeat(), [])).rejects.toBeInstanceOf(FolderFileNotOurs);

    expect(await theBeatFileIn(onDisk)).toBe('the writer’s own text');
  });
});

describe('reading a piece’s file and keeping a copy of one', () => {
  it('gives nothing where the piece’s folder is not there', async () => {
    await anEmptyFolderNamed(theFolderOnDisk);
    const { folder } = await (await aChosenFolderAt(theFolderOnDisk)).start('The Ferryman');

    expect(await folder.read('beat', 'Beat 2')).toBeUndefined();
  });

  it('gives nothing where the piece’s file is not there', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const { folder } = await (await aChosenFolderAt(theFolderOnDisk)).start('The Ferryman');
    const project = await onDisk.getDirectoryHandle('The Ferryman');
    await project.getDirectoryHandle('beat', { create: true });

    expect(await folder.read('beat', 'Beat 2')).toBeUndefined();
  });

  it('gives the text of a piece’s file', async () => {
    await anEmptyFolderNamed(theFolderOnDisk);
    const { folder } = await (await aChosenFolderAt(theFolderOnDisk)).start('The Ferryman');
    await folder.write(aBeat(), []);

    const read = await folder.read('beat', 'Beat 2');
    if (read === undefined) throw new Error('the piece’s file gave nothing');

    expect(await read.text()).toBe(pieceFileText(aBeat()));
  });

  it('copies what a read gave after the piece’s file is saved again', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const { folder } = await (await aChosenFolderAt(theFolderOnDisk)).start('The Ferryman');
    await folder.write(aBeat(), []);
    const read = await folder.read('beat', 'Beat 2');
    if (read === undefined) throw new Error('the piece’s file gave nothing');

    await folder.write(aBeat(), [await digestOf(pieceFileText(aBeat()))]);
    const name = await folder.keepCopy('beat', 'Beat 2', 'from the folder', read);

    const beat = await (await onDisk.getDirectoryHandle('The Ferryman')).getDirectoryHandle('beat');
    expect(await (await (await beat.getFileHandle(name)).getFile()).text()).toBe(
      pieceFileText(aBeat()),
    );
  });

  it('writes a copy beside the piece under the label, and numbers the next copy', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const { folder } = await (await aChosenFolderAt(theFolderOnDisk)).start('The Ferryman');

    expect(await folder.keepCopy('beat', 'Beat 2', 'from the folder', 'the writer’s version')).toBe(
      'Beat 2 (from the folder).md',
    );
    expect(await folder.keepCopy('beat', 'Beat 2', 'from the folder', 'the app’s version')).toBe(
      'Beat 2 (from the folder) 2.md',
    );

    const beat = await (await onDisk.getDirectoryHandle('The Ferryman')).getDirectoryHandle('beat');
    expect(await entryNamesIn(beat)).toEqual([
      'Beat 2 (from the folder) 2.md',
      'Beat 2 (from the folder).md',
    ]);
    expect(
      await (await (await beat.getFileHandle('Beat 2 (from the folder).md')).getFile()).text(),
    ).toBe('the writer’s version');
  });

  it('counts a copy whose name differs only in case as taken', async () => {
    await anEmptyFolderNamed(theFolderOnDisk);
    const { folder } = await (await aChosenFolderAt(theFolderOnDisk)).start('The Ferryman');
    await folder.keepCopy('beat', 'Beat 2', 'from the folder', 'the writer’s version');

    expect(await folder.keepCopy('beat', 'Beat 2', 'FROM THE FOLDER', 'the app’s version')).toBe(
      'Beat 2 (FROM THE FOLDER) 2.md',
    );
  });

  it('copies the bytes it is given unchanged, including bytes that are not UTF-8', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const { folder } = await (await aChosenFolderAt(theFolderOnDisk)).start('The Ferryman');
    const beat = await (
      await onDisk.getDirectoryHandle('The Ferryman')
    ).getDirectoryHandle('beat', {
      create: true,
    });
    const bytes = new Uint8Array([0x4d, 0x61, 0x72, 0x65, 0x6e, 0xe9]);
    await writingBytesIn(beat, 'Beat 2.md', bytes);

    const read = await folder.read('beat', 'Beat 2');
    if (read === undefined) throw new Error('the piece’s file gave nothing');
    const name = await folder.keepCopy('beat', 'Beat 2', 'from the folder', read);

    expect(name).toBe('Beat 2 (from the folder).md');
    const copied = await (await beat.getFileHandle(name)).getFile();
    expect([...new Uint8Array(await copied.arrayBuffer())]).toEqual([...bytes]);
  });
});

describe('a piece’s folder or file name the platform refuses', () => {
  it.each([
    ['a parent as the directory', '..', 'Beat 2'],
    ['a folder and a name as the directory', 'a/b', 'Beat 2'],
    ['a stem reaching out of the folder', 'beat', '../x'],
  ])('refuses %s, writing nothing into the projects folder', async (_, directory, stem) => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const { folder } = await (await aChosenFolderAt(theFolderOnDisk)).start('The Ferryman');

    await expect(folder.write(aBeat({ directory, stem }), [])).rejects.toBeInstanceOf(TypeError);

    expect(await entryNamesIn(onDisk)).toEqual(['The Ferryman']);
  });
});

describe('a piece’s folder or file the platform holds something else at', () => {
  const whereTheFolderIsNotFree: [
    string,
    (project: FileSystemDirectoryHandle) => Promise<void>,
    string[],
  ][] = [
    [
      'a file stands where the piece’s folder goes',
      async (project) => {
        await writingIn(project, 'beat', 'the writer’s own text');
      },
      ['file beat', 'file project.md'],
    ],
    [
      'a folder stands where the piece’s file goes',
      async (project) => {
        const beat = await project.getDirectoryHandle('beat', { create: true });
        await beat.getDirectoryHandle('Beat 2.md', { create: true });
      },
      ['directory beat', 'file project.md'],
    ],
  ];

  it.each(whereTheFolderIsNotFree)(
    'refuses a write where %s, and leaves what stands',
    async (_, stage, stands) => {
      const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
      const { folder } = await (await aChosenFolderAt(theFolderOnDisk)).start('The Ferryman');
      const project = await onDisk.getDirectoryHandle('The Ferryman');
      await stage(project);

      const refused = await folder.write(aBeat(), []).catch((error: unknown) => error);

      expect(refused).toBeInstanceOf(DOMException);
      expect(refused).toHaveProperty('name', 'TypeMismatchError');
      expect(await whatStandsIn(project)).toEqual(stands);
    },
  );
});

describe('the titles of the projects in the chosen folder', () => {
  it('gives the titles of the two projects started in it', async () => {
    await anEmptyFolderNamed(theFolderOnDisk);
    const chosen = await aChosenFolderAt(theFolderOnDisk);
    await chosen.start('The Ferryman');
    await chosen.start('Salt Year');

    expect([...(await titlesOf(chosen))].sort()).toEqual(['Salt Year', 'The Ferryman']);
  });

  const passedOver: [string, (folder: FileSystemDirectoryHandle) => Promise<void>][] = [
    [
      'a file',
      async (folder) => {
        await writingIn(folder, 'Notes.txt', 'the writer’s notes');
      },
    ],
    [
      'a folder with no project.md',
      async (folder) => {
        await folder.getDirectoryHandle('Journal', { create: true });
      },
    ],
    [
      'a folder where project.md is itself a folder',
      async (folder) => {
        const journal = await folder.getDirectoryHandle('Journal', { create: true });
        await journal.getDirectoryHandle('project.md', { create: true });
      },
    ],
    [
      'a folder whose project.md has neither title nor method',
      async (folder) => {
        const journal = await folder.getDirectoryHandle('Journal', { create: true });
        await writingIn(journal, 'project.md', '---\nversion: 2\n---\n');
      },
    ],
  ];

  it.each(passedOver)('passes over %s beside a project', async (_, stage) => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const chosen = await aChosenFolderAt(theFolderOnDisk);
    await chosen.start('The Ferryman');
    await stage(onDisk);

    expect(await titlesOf(chosen)).toEqual(['The Ferryman']);
  });

  it('gives the title of a project whose project.md has lost its method', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const project = await onDisk.getDirectoryHandle('Ferry', { create: true });
    await writingIn(project, 'project.md', '---\ntitle: "The Ferryman"\n---\n');

    expect(await titlesOf(await aChosenFolderAt(theFolderOnDisk))).toEqual(['The Ferryman']);
  });

  const unreadable: [string, (project: FileSystemDirectoryHandle) => Promise<void>][] = [
    [
      'cannot be read',
      async (project) => {
        const file = await project.getFileHandle('project.md');
        Object.defineProperty(file, 'getFile', {
          value: async () => {
            throw new Error('the project file could not be read');
          },
        });
        Object.defineProperty(project, 'getFileHandle', { value: async () => file });
      },
    ],
    [
      'the browser refuses to open',
      async (project) => {
        Object.defineProperty(project, 'getFileHandle', {
          value: async () => {
            throw new DOMException('the browser refused', 'NotAllowedError');
          },
        });
      },
    ],
  ];

  it.each(unreadable)(
    'gives the folder’s name for a project whose project.md %s',
    async (_, stage) => {
      const onDisk = await anEmptyFolderNamed('a folder with an unreadable project');
      const chosen = await fileSystemFolders(snowflakeExtended, {
        showDirectoryPicker: async () => onDisk,
      }).choose();
      if (chosen === undefined) throw new Error('the picker gave nothing');
      await chosen.start('The Ferryman');
      const broken = await onDisk.getDirectoryHandle('Broken', { create: true });
      await writingIn(broken, 'project.md', '---\ntitle: "Salt Year"\n---\n');
      await stage(broken);
      const entries = onDisk.values.bind(onDisk);
      Object.defineProperty(onDisk, 'values', {
        value: async function* () {
          for await (const entry of entries()) yield entry.name === 'Broken' ? broken : entry;
        },
      });

      expect([...(await titlesOf(chosen))].sort()).toEqual(['Broken', 'The Ferryman']);
    },
  );

  it('reads a project started with no title as an empty title', async () => {
    await anEmptyFolderNamed(theFolderOnDisk);
    const chosen = await aChosenFolderAt(theFolderOnDisk);
    await chosen.start('');

    expect(await titlesOf(chosen)).toEqual(['']);
  });

  it('gives no titles for a folder with no projects', async () => {
    await anEmptyFolderNamed(theFolderOnDisk);

    expect(await titlesOf(await aChosenFolderAt(theFolderOnDisk))).toEqual([]);
  });

  it('fails when the folder’s contents cannot be read', async () => {
    const onDisk = await anEmptyFolderNamed('a folder that cannot be listed');
    Object.defineProperty(onDisk, 'values', {
      value: () => {
        throw new Error('the folder could not be listed');
      },
    });
    const chosen = await fileSystemFolders(snowflakeExtended, {
      showDirectoryPicker: async () => onDisk,
    }).choose();
    if (chosen === undefined) throw new Error('the picker gave nothing');

    await expect(titlesOf(chosen)).rejects.toThrow('the folder could not be listed');
  });
});

describe('a project listed in the chosen folder', () => {
  it('names the folder each title sits in', async () => {
    await anEmptyFolderNamed(theFolderOnDisk);
    const chosen = await aChosenFolderAt(theFolderOnDisk);
    await chosen.start('The Ferryman');
    await chosen.start('The Ferryman');

    expect(
      [...(await chosen.projects())].sort((one, other) => one.name.localeCompare(other.name)),
    ).toEqual([
      { title: 'The Ferryman', name: 'The Ferryman' },
      { title: 'The Ferryman', name: 'The Ferryman 2' },
    ]);
  });
});

describe('a project opened from its folder', () => {
  const textOf = async (blob: Blob): Promise<string> => await blob.text();

  it('gives its project file’s fields and every file in the folders beside it', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const chosen = await aChosenFolderAt(theFolderOnDisk);
    const started = await chosen.start('The Ferryman');
    await started.folder.write(aBeat(), []);
    const project = await onDisk.getDirectoryHandle('The Ferryman');
    await writingIn(project, 'Notes.txt', 'the writer’s notes');
    const nested = await (
      await project.getDirectoryHandle('beat')
    ).getDirectoryHandle('old', {
      create: true,
    });
    await writingIn(nested, 'Beat 9.md', 'an old beat');

    const held = await chosen.open('The Ferryman');

    expect(held).toMatchObject({
      name: 'The Ferryman',
      title: 'The Ferryman',
      method: 'snowflake-extended',
      version: snowflakeExtended.version,
    });
    expect(held?.files.map(({ directory, name }) => `${directory}/${name}`)).toEqual([
      'beat/Beat 2.md',
    ]);
    expect(await textOf(held!.files[0]!.blob)).toBe(pieceFileText(aBeat()));
  });

  it('writes to the folder it opened', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const chosen = await aChosenFolderAt(theFolderOnDisk);
    await chosen.start('The Ferryman');

    const held = await chosen.open('The Ferryman');
    await held!.folder.write(aBeat(), []);

    expect(await theBeatFileIn(onDisk)).toBe(pieceFileText(aBeat()));
  });

  it('gives nothing for a folder that is not there', async () => {
    await anEmptyFolderNamed(theFolderOnDisk);

    expect(await (await aChosenFolderAt(theFolderOnDisk)).open('The Ferryman')).toBeUndefined();
  });

  it('gives nothing for a folder with no project.md', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    await onDisk.getDirectoryHandle('Journal', { create: true });

    expect(await (await aChosenFolderAt(theFolderOnDisk)).open('Journal')).toBeUndefined();
  });

  it('gives no version for a project.md that has lost it', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const project = await onDisk.getDirectoryHandle('Ferry', { create: true });
    await writingIn(
      project,
      'project.md',
      '---\ntitle: "The Ferryman"\nmethod: snowflake-extended\n---\n',
    );

    expect((await (await aChosenFolderAt(theFolderOnDisk)).open('Ferry'))?.version).toBeUndefined();
  });
});

describe('the title a chosen folder holds in its own project.md', () => {
  it.each([
    [
      'a project.md with Windows line endings',
      '---\r\ntitle: My Book\r\nmethod: snowflake-extended\r\nversion: 2\r\n---\r\n',
      'My Book',
    ],
    [
      'a project.md whose title was typed in by hand, with no quotes',
      '---\ntitle: My Book\n---\n',
      'My Book',
    ],
    [
      'a title holding a line separator',
      '---\ntitle: "a\u2028b"\nmethod: snowflake-extended\nversion: 2\n---\n',
      'a\u2028b',
    ],
  ])('reads the title %s holds', async (what, file, title) => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    await writingIn(onDisk, 'project.md', file);

    expect(await (await aChosenFolderAt(theFolderOnDisk)).ownTitle()).toBe(title);
  });

  it('is the title the app wrote there', async () => {
    await anEmptyFolderNamed(theFolderOnDisk);
    await (await aChosenFolderAt(theFolderOnDisk)).start('The Ferryman');

    expect(await (await aChosenFolderAt(theFolderOnDisk, 'The Ferryman')).ownTitle()).toBe(
      'The Ferryman',
    );
  });

  it('is empty where the project was started with no title', async () => {
    await anEmptyFolderNamed(theFolderOnDisk);
    await (await aChosenFolderAt(theFolderOnDisk)).start('');

    expect(await (await aChosenFolderAt(theFolderOnDisk, 'Untitled project')).ownTitle()).toBe('');
  });

  it('is nothing where the folder holds no project.md', async () => {
    await anEmptyFolderNamed(theFolderOnDisk);

    expect(await (await aChosenFolderAt(theFolderOnDisk)).ownTitle()).toBeUndefined();
  });
});

const asking = (
  handle: FileSystemDirectoryHandle,
  now: PermissionState,
  answer: PermissionState = now,
): FileSystemDirectoryHandle => {
  let state = now;
  Object.defineProperty(handle, 'queryPermission', { value: async () => state });
  Object.defineProperty(handle, 'requestPermission', {
    value: async () => {
      state = answer;
      return answer;
    },
  });
  return handle;
};

describe('the folder of a project the browser keeps', () => {
  const theFerryman: Project = {
    title: 'The Ferryman',
    method: snowflakeExtended.name,
    version: snowflakeExtended.version,
    folder: 'The Ferryman',
    pieces: [],
  };

  it('is given though a file in it cannot be read', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const chosen = await aChosenFolderAt(theFolderOnDisk);
    await chosen.start('The Ferryman');
    const project = await onDisk.getDirectoryHandle('The Ferryman');
    Object.defineProperty(project, 'values', {
      value: () => {
        throw new Error('a file could not be read');
      },
    });
    Object.defineProperty(onDisk, 'getDirectoryHandle', { value: async () => project });
    const held = await fileSystemFolders(snowflakeExtended, {
      showDirectoryPicker: async () => onDisk,
    }).choose();

    const folder = await held!.folderFor('The Ferryman', theFerryman);
    await folder!.write(aBeat(), []);

    expect(await theBeatFileIn(await theFolderAt([theFolderOnDisk]))).toBe(pieceFileText(aBeat()));
  });

  it.each([
    ['title', { title: 'The Ghost' }],
    ['method', { method: 'another-method' }],
  ])('is not given where its project file names another %s', async (_, over) => {
    await anEmptyFolderNamed(theFolderOnDisk);
    const chosen = await aChosenFolderAt(theFolderOnDisk);
    await chosen.start('The Ferryman');

    expect(await chosen.folderFor('The Ferryman', { ...theFerryman, ...over })).toBeUndefined();
  });

  it('is not given where it is not there', async () => {
    await anEmptyFolderNamed(theFolderOnDisk);
    const chosen = await aChosenFolderAt(theFolderOnDisk);

    expect(await chosen.folderFor('The Ferryman', theFerryman)).toBeUndefined();
  });
});

describe('the project’s folder the app kept, when the app opens again', () => {
  const theFerryman: Project = {
    title: 'The Ferryman',
    method: snowflakeExtended.name,
    version: snowflakeExtended.version,
    folder: 'The Ferryman',
    pieces: [],
  };

  const heldWith = async (
    now: PermissionState,
    answer?: PermissionState,
    project: Project = theFerryman,
  ): Promise<HeldFolder> => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    await (await aChosenFolderAt(theFolderOnDisk)).start('The Ferryman');
    const handles = aHandleStore();
    await handles.put(asking(onDisk, now, answer));
    return heldProjectFolder(handles, project);
  };

  const reconnected = async (held: HeldFolder) => {
    if (held.kind !== 'disconnected') throw new Error(`the folder was ${held.kind}`);
    return held.reconnect();
  };

  it('is connected where the browser still lets the app write in it', async () => {
    expect((await heldWith('granted')).kind).toBe('connected');
  });

  it('is disconnected where the browser would ask again, and connects once the writer allows it', async () => {
    const held = await heldWith('prompt', 'granted');
    expect(held.kind).toBe('disconnected');

    const answer = await reconnected(held);
    if (answer.kind !== 'connected') throw new Error(`the folder was ${answer.kind}`);
    await answer.folder.write(aBeat(), []);

    expect(await theBeatFileIn(await theFolderAt([theFolderOnDisk]))).toContain(
      '## One-sentence summary',
    );
  });

  it('is refused where the writer does not allow it', async () => {
    expect((await reconnected(await heldWith('prompt', 'denied'))).kind).toBe('refused');
  });

  it('is unanswered where the writer closes the browser’s question', async () => {
    expect((await reconnected(await heldWith('prompt', 'prompt'))).kind).toBe('unanswered');
  });

  it('is not found where the writer allows it but the project’s folder holds another project', async () => {
    const held = await heldWith('prompt', 'granted', { ...theFerryman, title: 'The Ghost' });

    expect((await reconnected(held)).kind).toBe('not-found');
  });

  it('is not found where the projects folder holds no folder of its name', async () => {
    const held = await heldWith('granted', 'granted', { ...theFerryman, folder: 'Salt Road' });

    expect(held).toEqual({ kind: 'not-found', projectsFolder: theFolderOnDisk });
  });

  it('is not found where the projects folder itself can’t be read', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    const handles = aHandleStore();
    await handles.put(asking(onDisk, 'granted'));
    await (await navigator.storage.getDirectory()).removeEntry(theFolderOnDisk);

    expect(await heldProjectFolder(handles, theFerryman)).toEqual({
      kind: 'not-found',
      projectsFolder: theFolderOnDisk,
    });
  });

  it('is refused where the browser already refused it', async () => {
    expect((await heldWith('denied')).kind).toBe('refused');
  });

  it('is missing where the app kept no folder', async () => {
    expect((await heldProjectFolder(aHandleStore(), theFerryman)).kind).toBe('missing');
  });
});

describe('the projects folder the app kept', () => {
  const heldWith = async (
    now: PermissionState,
    answer?: PermissionState,
    taken: readonly string[] = [],
  ): Promise<HeldProjectsFolder> => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    await (await aChosenFolderAt(theFolderOnDisk)).start('The Ferryman');
    const handles = aHandleStore();
    await handles.put(asking(onDisk, now, answer));
    return heldProjectsFolder(snowflakeExtended, handles, async () => taken);
  };

  const folderOf = (held: { readonly kind: string; readonly folder?: ProjectsFolder }) => {
    if (held.folder === undefined) throw new Error(`the folder was ${held.kind}`);
    return held.folder;
  };

  const reconnected = async (held: HeldProjectsFolder) => {
    if (held.kind !== 'disconnected') throw new Error(`the folder was ${held.kind}`);
    return held.reconnect();
  };

  it('is connected where the browser still lets the app write in it, and lists its projects', async () => {
    const folder = folderOf(await heldWith('granted'));

    expect(folder.name).toBe(theFolderOnDisk);
    expect(await titlesOf(folder)).toEqual(['The Ferryman']);
  });

  it('gives no new project a name the browser keeps a project under', async () => {
    const folder = folderOf(await heldWith('granted', 'granted', ['Salt Road']));

    expect(await folder.freeNameFor('Salt Road')).toBe('Salt Road 2');
  });

  it('is disconnected where the browser would ask again, and connects once the writer allows it', async () => {
    const held = await heldWith('prompt', 'granted');
    expect(held).toMatchObject({ kind: 'disconnected', projectsFolder: theFolderOnDisk });

    expect(await titlesOf(folderOf(await reconnected(held)))).toEqual(['The Ferryman']);
  });

  it('is refused where the writer does not allow it', async () => {
    expect((await reconnected(await heldWith('prompt', 'denied'))).kind).toBe('refused');
  });

  it('is unanswered where the writer closes the browser’s question', async () => {
    expect((await reconnected(await heldWith('prompt', 'prompt'))).kind).toBe('unanswered');
  });

  it('is refused where the browser already refused it', async () => {
    expect(await heldWith('denied')).toEqual({ kind: 'refused', projectsFolder: theFolderOnDisk });
  });

  it('is missing where the app kept no folder', async () => {
    expect((await heldProjectsFolder(snowflakeExtended, aHandleStore())).kind).toBe('missing');
  });

  it('is missing where the browser cannot say if the app may write in it', async () => {
    const onDisk = await anEmptyFolderNamed(theFolderOnDisk);
    Object.defineProperty(onDisk, 'queryPermission', { value: undefined });
    const handles = aHandleStore();
    await handles.put(onDisk);

    expect((await heldProjectsFolder(snowflakeExtended, handles)).kind).toBe('missing');
  });
});
