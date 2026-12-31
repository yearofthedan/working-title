import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vite-plus/test';
import { branch, elaborate, newProject, recorded, type Project } from '../../domain/project';
import { digestOf } from '../../ports/piece-file';
import { aFakeFolder, type FakeFolder, type Written } from '../../test-helpers/folders/fake-folder';
import { aFakeTimer, type FakeTimer } from '../../test-helpers/folders/fake-timer';
import { ids } from '../../test-helpers/seed/ids';
import { toyMethod } from '../../test-helpers/seed/toy-method';
import { folderWriter, type WriteChange } from './folder-writer';

const theItem = toyMethod.rootDefinition.childDefinition!;

const aProjectWithTwoItems = (): Project =>
  branch(branch(newProject(toyMethod, ids()), 'id-1', theItem, 'id-2'), 'id-1', theItem, 'id-3');

const aWriter = (
  options: {
    readonly folder?: FakeFolder;
    readonly timer?: FakeTimer;
    readonly project?: Project;
    readonly record?: (change: WriteChange) => Promise<void>;
    readonly couldNotWrite?: () => void;
    readonly wroteAgain?: () => void;
  } = {},
) => {
  let project = options.project ?? aProjectWithTwoItems();
  const timer = options.timer ?? aFakeTimer();
  const folder = options.folder ?? aFakeFolder(timer);
  const changes: WriteChange[] = [];
  const writer = folderWriter({
    method: toyMethod,
    folder: folder.folder,
    project: () => project,
    record:
      options.record ??
      (async (change) => {
        changes.push(change);
        project = recorded(project, change.pieceId, change);
      }),
    timer,
    couldNotWrite: options.couldNotWrite,
    wroteAgain: options.wroteAgain,
  });
  return {
    writer,
    folder,
    timer,
    changes,
    project: () => project,
    setProject: (next: Project) => {
      project = next;
    },
  };
};

const whenATextIsDigested = (run: (text: string) => void): { readonly restore: () => void } => {
  const digest = crypto.subtle.digest.bind(crypto.subtle);
  const digests = vi.spyOn(crypto.subtle, 'digest').mockImplementation(async (name, data) => {
    run(new TextDecoder().decode(data));
    return digest(name, data);
  });
  return { restore: () => digests.mockRestore() };
};

const without = (project: Project, pieceId: string): Project => ({
  ...project,
  pieces: project.pieces.filter(({ id }) => id !== pieceId),
});

const aFolderHoldingItsWrites = (timer: FakeTimer) => {
  const asked = Promise.withResolvers<void>();
  const release = Promise.withResolvers<void>();
  const folder = aFakeFolder(timer, () => {
    asked.resolve();
    return release.promise;
  });
  return { asked: asked.promise, release, folder };
};

describe('writing a piece as the writer types', () => {
  it('writes a piece 2 s after its last change, and not before', async () => {
    const { writer, folder, timer } = aWriter();

    writer.changed('id-2');
    timer.advance(1900);
    await writer.settled();
    expect(folder.writes).toEqual([]);

    timer.advance(100);
    await writer.settled();
    expect(folder.writes).toHaveLength(1);
  });

  it('writes changes coming every second by 10 s after the first, and again within 10 s of the next one not yet written', async () => {
    const { writer, folder, timer, project, setProject } = aWriter();

    for (let second = 0; second < 25; second += 1) {
      setProject(elaborate(project(), 'id-2', 'title', `the text at second ${second}`));
      writer.changed('id-2');
      timer.advance(1000);
      await writer.settled();
    }

    expect(folder.writes.map(({ at }) => at)).toEqual([10000, 20000]);
  });

  it('writes text typed during a write afterwards, and the first write holds the text from before', async () => {
    const { writer, folder, timer, project, setProject } = aWriter();

    writer.changed('id-2');
    timer.advance(2000);
    setProject(elaborate(project(), 'id-2', 'title', 'typed while the write was in flight'));
    writer.changed('id-2');
    await writer.settled();

    expect(folder.writes).toHaveLength(1);
    expect(folder.writes[0]?.text).not.toContain('typed while the write was in flight');

    timer.advance(2000);
    await writer.settled();
    expect(folder.writes).toHaveLength(2);
    expect(folder.writes[1]?.text).toContain('typed while the write was in flight');
  });

  it('writes two pieces without one waiting on the other', async () => {
    const timer = aFakeTimer();
    let folder: FakeFolder;
    folder = aFakeFolder(timer, async (piece) => {
      if (piece.id === 'id-2') await folder.oneFinished;
    });
    const { writer } = aWriter({ folder, timer });

    writer.changed('id-2');
    writer.changed('id-3');
    timer.advance(2000);
    await writer.settled();

    expect(folder.finished).toEqual(['id-3', 'id-2']);
  });

  it('writes one piece’s changes one after another, the last text winning', async () => {
    const digests = vi.spyOn(crypto.subtle, 'digest').mockImplementation(async (_, data) => {
      const hashed = createHash('sha256').update(new TextDecoder().decode(data), 'utf8').digest();
      const held = new ArrayBuffer(hashed.byteLength);
      new Uint8Array(held).set(hashed);
      return held;
    });
    try {
      const timer = aFakeTimer();
      const asked = Promise.withResolvers<void>();
      const release = Promise.withResolvers<void>();
      let active = 0;
      let mostActive = 0;
      const folder = aFakeFolder(timer, async () => {
        active += 1;
        mostActive = Math.max(mostActive, active);
        asked.resolve();
        await release.promise;
        active -= 1;
      });
      const { writer, project, setProject } = aWriter({ folder, timer });

      writer.changed('id-2');
      timer.advance(2000);
      await asked.promise;
      setProject(elaborate(project(), 'id-2', 'title', 'typed while the write was in flight'));
      writer.changed('id-2');
      timer.advance(2000);
      // shortcut: 20 microtask hops stand in for "let a write started at the deadline reach the folder"; raise them if the writer's chain grows
      for (let hop = 0; hop < 20; hop += 1) await Promise.resolve();

      release.resolve();
      await writer.settled();

      expect(mostActive).toBe(1);
      expect(folder.writes).toHaveLength(2);
      expect(folder.writes[1]?.text).toContain('typed while the write was in flight');
    } finally {
      digests.mockRestore();
    }
  });

  it('returns at once from a change while a write has not settled', async () => {
    const timer = aFakeTimer();
    const asked = Promise.withResolvers<void>();
    const folder = aFakeFolder(timer, () => {
      asked.resolve();
      return new Promise<void>(() => undefined);
    });
    const { writer } = aWriter({ folder, timer });

    writer.changed('id-2');
    timer.advance(2000);
    await asked.promise;
    writer.changed('id-2');

    expect(writer.stateOf('id-2')).toBe('waiting');
    expect(folder.writes).toHaveLength(1);
  });

  it('records the pending digest before the written one, and tells the folder it may hold nothing of the piece’s on a first write', async () => {
    const { writer, folder, timer, changes } = aWriter();

    writer.changed('id-2');
    timer.advance(2000);
    await writer.settled();

    expect(changes).toEqual([
      { pieceId: 'id-2', pending: folder.writes[0]?.gave },
      { pieceId: 'id-2', written: folder.writes[0]?.gave },
    ]);
    expect(folder.writes[0]?.ours).toEqual([]);
  });

  it('builds the document from the method, the piece’s stem and its facets in order', async () => {
    const typed = elaborate(
      elaborate(aProjectWithTwoItems(), 'id-2', 'title', 'the first'),
      'id-2',
      'body',
      'the page',
    );
    const { writer, folder, timer } = aWriter({ project: typed });

    writer.changed('id-2');
    timer.advance(2000);
    await writer.settled();

    expect(folder.writes[0]?.piece).toEqual({
      directory: 'item',
      stem: 'Item 1',
      id: 'id-2',
      definition: 'item',
      parent: 'id-1',
      order: 0,
      facets: [
        { label: 'Title', text: 'the first' },
        { label: 'Note', text: '' },
        { label: 'Body', text: 'the page' },
      ],
    });
  });

  it('does not write a piece whose text is what the app last wrote', async () => {
    const { writer, folder, timer } = aWriter();

    writer.changed('id-2');
    timer.advance(2000);
    await writer.settled();
    expect(folder.writes).toHaveLength(1);

    writer.changed('id-2');
    timer.advance(2000);
    await writer.settled();

    expect(folder.writes).toHaveLength(1);
    expect(writer.stateOf('id-2')).toBe('written');
  });

  it('reports a piece nothing has changed as written', () => {
    const { writer } = aWriter();

    expect(writer.stateOf('id-3')).toBe('written');
  });

  it('reports a piece waiting while a change is owed, and written once the file holds it', async () => {
    const { writer, timer } = aWriter();

    writer.changed('id-2');
    expect(writer.stateOf('id-2')).toBe('waiting');

    timer.advance(2000);
    await writer.settled();
    expect(writer.stateOf('id-2')).toBe('written');
  });
});

describe('a write that cannot go through', () => {
  it('marks the piece changed where the file holds text the app did not write, and leaves the other pieces writing', async () => {
    const { writer, folder, timer } = aWriter();
    folder.files.set('item/Item 1.md', 'the writer’s own text');

    writer.changed('id-2');
    writer.changed('id-3');
    timer.advance(2000);
    await writer.settled();

    expect(writer.stateOf('id-2')).toBe('changed');
    expect(writer.changeOf('id-2')?.text).toBe('the writer’s own text');
    expect(writer.stateOf('id-3')).toBe('written');
    expect(folder.files.get('item/Item 1.md')).toBe('the writer’s own text');

    writer.changed('id-2');
    timer.advance(10000);
    await writer.settled();
    expect(writer.stateOf('id-2')).toBe('changed');
    expect(folder.writes.filter(({ piece }) => piece.id === 'id-2')).toHaveLength(1);
  });

  it.each([
    ['a name the platform refuses', new TypeError('the platform refuses that name')],
    ['a file the platform holds a folder at', new DOMException('held', 'TypeMismatchError')],
  ])('marks the piece failed where the write fails with %s', async (_, refused) => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer, () => {
      throw refused;
    });
    const { writer } = aWriter({ folder, timer });

    writer.changed('id-2');
    timer.advance(2000);
    await writer.settled();

    expect(writer.stateOf('id-2')).toBe('failed');
  });

  it('does not try a piece again for a change made during the write that failed for good', async () => {
    const timer = aFakeTimer();
    const { asked, release, folder } = aFolderHoldingItsWrites(timer);
    const { writer } = aWriter({ folder, timer });

    writer.changed('id-2');
    timer.advance(2000);
    await asked;
    writer.changed('id-2');
    release.reject(new TypeError('the platform refuses that name'));
    await writer.settled();
    timer.advance(10000);
    await writer.settled();

    expect(writer.stateOf('id-2')).toBe('failed');
    expect(folder.writes).toHaveLength(1);
  });

  it('writes nothing for a piece the project does not have', async () => {
    const { writer, folder, timer } = aWriter();

    writer.changed('a piece the project does not have');
    timer.advance(10000);
    await writer.settled();

    expect(folder.writes).toEqual([]);
  });

  it('keeps a piece waiting where the folder refused the write for now', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer, () => {
      throw new DOMException('the writer did not allow it', 'NotAllowedError');
    });
    const { writer } = aWriter({ folder, timer });

    writer.changed('id-2');
    timer.advance(2000);
    await writer.settled();

    expect(writer.stateOf('id-2')).toBe('waiting');
  });

  it('retries a piece whose write failed for a reason that may pass', async () => {
    const timer = aFakeTimer();
    let attempts = 0;
    const folder = aFakeFolder(timer, () => {
      attempts += 1;
      if (attempts === 1) throw new Error('the disk went away');
    });
    const { writer } = aWriter({ folder, timer });

    writer.changed('id-2');
    timer.advance(2000);
    await writer.settled();
    expect(writer.stateOf('id-2')).toBe('waiting');

    timer.advance(2000);
    await writer.settled();
    expect(writer.stateOf('id-2')).toBe('written');
  });

  it('writes the text again when the file may hold a write whose record was lost', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    let project = aProjectWithTwoItems();
    let records = 0;
    const record = async (change: WriteChange): Promise<void> => {
      records += 1;
      if (records === 4) throw new Error('the store would not save');
      project = recorded(project, change.pieceId, change);
    };
    const writer = folderWriter({
      method: toyMethod,
      folder: folder.folder,
      project: () => project,
      record,
      timer,
    });

    project = elaborate(project, 'id-2', 'title', 'the first text');
    writer.changed('id-2');
    timer.advance(2000);
    await writer.settled();

    project = elaborate(project, 'id-2', 'title', 'the second text');
    writer.changed('id-2');
    timer.advance(2000);
    await writer.settled();

    project = elaborate(project, 'id-2', 'title', 'the first text');
    writer.changed('id-2');
    timer.advance(2000);
    await writer.settled();

    expect(folder.writes).toHaveLength(3);
    expect(folder.files.get('item/Item 1.md')).toContain('the first text');
    expect(writer.stateOf('id-2')).toBe('written');
  });

  it('writes again after a record that failed, since the file holds the digest recorded as pending', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    let project = aProjectWithTwoItems();
    let records = 0;
    const record = async (change: WriteChange): Promise<void> => {
      records += 1;
      if (records === 2) throw new Error('the store would not save');
      project = recorded(project, change.pieceId, change);
    };

    const first = folderWriter({
      method: toyMethod,
      folder: folder.folder,
      project: () => project,
      record,
      timer,
    });
    first.changed('id-2');
    timer.advance(2000);
    await first.settled();

    expect(records).toBe(2);
    project = elaborate(project, 'id-2', 'title', 'typed after the record failed');

    const later = aFakeTimer();
    const again = folderWriter({
      method: toyMethod,
      folder: folder.folder,
      project: () => project,
      record: async (change) => {
        project = recorded(project, change.pieceId, change);
      },
      timer: later,
    });
    again.changed('id-2');
    later.advance(2000);
    await again.settled();

    expect(again.stateOf('id-2')).toBe('written');
    expect(folder.files.get('item/Item 1.md')).toContain('typed after the record failed');
  });

  it('leaves the file alone where recording the pending digest fails, and a later writer writes it again', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    let project = aProjectWithTwoItems();
    let records = 0;
    const record = async (change: WriteChange): Promise<void> => {
      records += 1;
      if (records === 3) throw new Error('the store would not save');
      project = recorded(project, change.pieceId, change);
    };
    const first = folderWriter({
      method: toyMethod,
      folder: folder.folder,
      project: () => project,
      record,
      timer,
    });

    project = elaborate(project, 'id-2', 'title', 'the first text');
    first.changed('id-2');
    timer.advance(2000);
    await first.settled();

    project = elaborate(project, 'id-2', 'title', 'the second text');
    first.changed('id-2');
    timer.advance(2000);
    await first.settled();

    expect(folder.files.get('item/Item 1.md')).toContain('the first text');

    const later = aFakeTimer();
    const again = folderWriter({
      method: toyMethod,
      folder: folder.folder,
      project: () => project,
      record: async (change) => {
        project = recorded(project, change.pieceId, change);
      },
      timer: later,
    });
    again.changed('id-2');
    later.advance(2000);
    await again.settled();

    expect(again.stateOf('id-2')).toBe('written');
    expect(folder.files.get('item/Item 1.md')).toContain('the second text');
  });
});

describe('a piece’s file changed outside the app', () => {
  const aPieceWrittenByTheApp = async (): Promise<{
    readonly folder: FakeFolder;
    readonly wrote: Written;
  }> => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const { writer } = aWriter({ folder, timer });
    writer.changed('id-2');
    timer.advance(2000);
    await writer.settled();
    const wrote = folder.writes[0];
    if (wrote === undefined) throw new Error('the piece was not written');
    return { folder, wrote };
  };

  const writtenBefore = (digest: string): Project =>
    recorded(aProjectWithTwoItems(), 'id-2', { written: digest });

  it('records a refused write as written where the file already holds what the app would write', async () => {
    const { folder, wrote } = await aPieceWrittenByTheApp();
    const again = aWriter({
      folder,
      timer: aFakeTimer(),
      project: writtenBefore('a digest of text written before'),
    });

    again.writer.changed('id-2');
    again.timer.advance(2000);
    await again.writer.settled();

    expect(again.writer.stateOf('id-2')).toBe('written');
    expect(again.writer.changeOf('id-2')).toBeUndefined();
    expect(again.changes).toEqual([
      { pieceId: 'id-2', pending: wrote.gave },
      { pieceId: 'id-2', written: wrote.gave },
    ]);
  });

  it('retries a refused write where the piece’s file could not then be read', async () => {
    const timer = aFakeTimer();
    let reads = 0;
    const folder = aFakeFolder(timer, undefined, () => {
      reads += 1;
      if (reads === 1) throw new Error('the file went away');
    });
    const { writer } = aWriter({ folder, timer });
    folder.files.set('item/Item 1.md', 'the writer’s own text');

    writer.changed('id-2');
    timer.advance(2000);
    await writer.settled();
    expect(writer.stateOf('id-2')).toBe('waiting');

    timer.advance(2000);
    await writer.settled();

    expect(writer.stateOf('id-2')).toBe('changed');
    expect(writer.changeOf('id-2')?.text).toBe('the writer’s own text');
  });

  it('keeps the piece waiting where the refused write’s file gave nothing to read', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer, undefined, () => {
      folder.files.delete('item/Item 1.md');
    });
    const { writer } = aWriter({ folder, timer });
    folder.files.set('item/Item 1.md', 'the writer’s own text');

    writer.changed('id-2');
    timer.advance(2000);
    await writer.settled();

    expect(writer.stateOf('id-2')).toBe('waiting');
  });

  it('marks a piece changed on open where its file holds text the app did not write', async () => {
    const { folder, wrote } = await aPieceWrittenByTheApp();
    folder.files.set('item/Item 1.md', 'the writer’s own text');
    const again = aWriter({ folder, timer: aFakeTimer(), project: writtenBefore(wrote.gave) });

    again.writer.changed('id-2');
    again.writer.observe('id-2');
    await again.writer.settled();

    expect(again.writer.stateOf('id-2')).toBe('changed');
    expect(again.writer.changeOf('id-2')?.text).toBe('the writer’s own text');
    expect(folder.writes.filter(({ piece }) => piece.id === 'id-2')).toHaveLength(1);
  });

  it('records a file equal to what the app would write on open as written, not changed', async () => {
    const { folder, wrote } = await aPieceWrittenByTheApp();
    const again = aWriter({
      folder,
      timer: aFakeTimer(),
      project: writtenBefore('a digest of text written before'),
    });

    again.writer.changed('id-2');
    again.writer.observe('id-2');
    again.timer.advance(2000);
    await again.writer.settled();

    expect(again.writer.stateOf('id-2')).toBe('written');
    expect(again.writer.changeOf('id-2')).toBeUndefined();
    expect(again.changes).toEqual([{ pieceId: 'id-2', written: wrote.gave }]);
  });

  it('reports nothing on open where a piece’s file is missing or cannot be read', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer, undefined, (_directory, stem) => {
      if (stem === 'Item 2') throw new Error('the file could not be read');
    });
    const { writer } = aWriter({ folder, timer });

    writer.changed('id-2');
    writer.changed('id-3');
    writer.observe('id-2');
    writer.observe('id-3');
    timer.advance(2000);
    await writer.settled();

    expect(writer.stateOf('id-2')).toBe('written');
    expect(writer.stateOf('id-3')).toBe('written');
    expect(writer.changeOf('id-2')).toBeUndefined();
    expect(writer.changeOf('id-3')).toBeUndefined();
  });

  it('does not report a file the app wrote while the piece’s file was being read', async () => {
    const { wrote } = await aPieceWrittenByTheApp();
    const release = Promise.withResolvers<void>();
    const folder = aFakeFolder(aFakeTimer(), undefined, () => release.promise);
    folder.files.set('item/Item 1.md', wrote.text);
    const again = aWriter({
      folder,
      timer: aFakeTimer(),
      project: writtenBefore('a digest of text written before'),
    });

    again.writer.observe('id-2');
    again.setProject(recorded(again.project(), 'id-2', { written: wrote.gave }));
    release.resolve();
    await again.writer.settled();

    expect(again.writer.stateOf('id-2')).toBe('written');
    expect(again.writer.changeOf('id-2')).toBeUndefined();
    expect(again.changes).toEqual([]);
  });

  it('does not report a file recorded as the piece’s while the app was working out what it would write', async () => {
    const theFilesText = 'the writer’s own text';
    const theFilesDigest = await digestOf(theFilesText);
    const { folder, wrote } = await aPieceWrittenByTheApp();
    folder.files.set('item/Item 1.md', theFilesText);
    const again = aWriter({
      folder,
      timer: aFakeTimer(),
      project: writtenBefore('a digest of text written before'),
    });
    const digests = whenATextIsDigested((text) => {
      if (text === wrote.text) {
        again.setProject(recorded(again.project(), 'id-2', { written: theFilesDigest }));
      }
    });
    try {
      again.writer.observe('id-2');
      await again.writer.settled();
    } finally {
      digests.restore();
    }

    expect(again.project().pieces.find(({ id }) => id === 'id-2')?.written).toBe(theFilesDigest);
    expect(again.writer.stateOf('id-2')).toBe('written');
    expect(again.writer.changeOf('id-2')).toBeUndefined();
  });

  it('reports nothing on open for a piece that went while the app was working out what it would write', async () => {
    const { folder, wrote } = await aPieceWrittenByTheApp();
    folder.files.set('item/Item 1.md', 'the writer’s own text');
    const again = aWriter({ folder, timer: aFakeTimer() });
    const digests = whenATextIsDigested((text) => {
      if (text === wrote.text) again.setProject(without(again.project(), 'id-2'));
    });
    try {
      again.writer.observe('id-2');
      await again.writer.settled();
    } finally {
      digests.restore();
    }

    expect(again.project().pieces.map(({ id }) => id)).toEqual(['id-1', 'id-3']);
    expect(again.writer.changes()).toEqual([]);
  });

  const aRefusedWriteWhere = async (
    whileComparing: (project: Project, theFilesDigest: string) => Project,
  ) => {
    const theFilesText = 'the writer’s own text';
    const theFilesDigest = await digestOf(theFilesText);
    const { wrote } = await aPieceWrittenByTheApp();
    const timer = aFakeTimer();
    let fileRead = false;
    const folder = aFakeFolder(timer, undefined, () => {
      fileRead = true;
    });
    folder.files.set('item/Item 1.md', theFilesText);
    const refused = aWriter({ folder, timer });
    const digests = whenATextIsDigested((text) => {
      if (fileRead && text === wrote.text) {
        refused.setProject(whileComparing(refused.project(), theFilesDigest));
      }
    });
    try {
      refused.writer.changed('id-2');
      timer.advance(2000);
      await refused.writer.settled();
    } finally {
      digests.restore();
    }
    return { ...refused, theFilesDigest };
  };

  it('does not report a change after a refused write where the file’s text was recorded as the piece’s during the comparison', async () => {
    const { writer, project, theFilesDigest } = await aRefusedWriteWhere((held, written) =>
      recorded(held, 'id-2', { written }),
    );

    expect(project().pieces.find(({ id }) => id === 'id-2')?.written).toBe(theFilesDigest);
    expect(writer.stateOf('id-2')).toBe('written');
    expect(writer.changes()).toEqual([]);
  });

  it('does not report a change after a refused write where the piece went during the comparison', async () => {
    const { writer, project } = await aRefusedWriteWhere((held) => without(held, 'id-2'));

    expect(project().pieces.map(({ id }) => id)).toEqual(['id-1', 'id-3']);
    expect(writer.changes()).toEqual([]);
  });

  it('marks a piece changed on open where its file holds what the app wrote for another piece', async () => {
    const { folder, wrote } = await aPieceWrittenByTheApp();
    folder.files.set('item/Item 2.md', wrote.text);
    const again = aWriter({ folder, timer: aFakeTimer(), project: writtenBefore(wrote.gave) });

    again.writer.observe('id-3');
    await again.writer.settled();

    expect(again.writer.stateOf('id-3')).toBe('changed');
    expect(again.writer.changeOf('id-3')?.text).toBe(wrote.text);
  });

  it('marks a piece changed where its file does not decode as UTF-8, and says the text was not decoded strictly', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const { writer } = aWriter({ folder, timer });
    folder.bytes.set('item/Item 1.md', new Uint8Array([0xe9]));

    writer.changed('id-2');
    timer.advance(2000);
    await writer.settled();

    expect(writer.stateOf('id-2')).toBe('changed');
    expect(writer.changeOf('id-2')?.strict).toBe(false);
  });

  it('tells a listener when a piece becomes changed and when it is settled', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const { writer, project, setProject } = aWriter({ folder, timer });
    let told = 0;
    writer.watchChanges(() => {
      told += 1;
    });
    folder.files.set('item/Item 1.md', 'the writer’s own text');

    writer.changed('id-2');
    timer.advance(2000);
    await writer.settled();
    expect(told).toBe(1);

    const digest = await digestOf('the writer’s own text');
    setProject(recorded(project(), 'id-2', { written: digest, pending: digest }));
    writer.changed('id-2');

    expect(told).toBe(2);
    expect(writer.stateOf('id-2')).toBe('waiting');
  });

  it('reports no change once a piece’s file has been written', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const { writer } = aWriter({ folder, timer });

    writer.changed('id-2');
    timer.advance(2000);
    await writer.settled();

    expect(writer.changes()).toEqual([]);
  });

  it('stops telling a listener it was asked to stop', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const { writer, project, setProject } = aWriter({ folder, timer });
    let told = 0;
    const stop = writer.watchChanges(() => {
      told += 1;
    });
    folder.files.set('item/Item 1.md', 'the writer’s own text');

    writer.changed('id-2');
    timer.advance(2000);
    await writer.settled();
    expect(told).toBe(1);

    stop();
    const digest = await digestOf('the writer’s own text');
    setProject(recorded(project(), 'id-2', { written: digest, pending: digest }));
    writer.changed('id-2');

    expect(told).toBe(1);
  });

  it('tells a listener when a re-read shows different text, and not when it shows the same', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer);
    const { writer } = aWriter({ folder, timer });
    folder.files.set('item/Item 1.md', 'the writer’s own text');

    writer.changed('id-2');
    timer.advance(2000);
    await writer.settled();
    let told = 0;
    writer.watchChanges(() => {
      told += 1;
    });

    await writer.reread('id-2');
    expect(told).toBe(0);

    folder.files.set('item/Item 1.md', 'the writer’s own text, changed');
    await writer.reread('id-2');

    expect(told).toBe(1);
    expect(writer.changeOf('id-2')?.text).toBe('the writer’s own text, changed');
  });

  it('reads nothing again for a piece the project does not have', async () => {
    const { writer } = aWriter();

    expect(await writer.reread('a piece the project does not have')).toBeUndefined();
  });

  it('reports no change for a piece it was never told of', () => {
    const { writer } = aWriter();

    expect(writer.changeOf('a piece it was never told of')).toBeUndefined();
  });

  it('has nothing to settle after observing a piece the project does not have', async () => {
    const whole = aProjectWithTwoItems();
    const { writer, setProject } = aWriter({ project: without(whole, 'id-2') });
    let settled = false;

    writer.observe('id-2');
    const settling = writer.settled().then(() => {
      settled = true;
    });
    // shortcut: 20 microtask hops stand in for "let settling end", since a wait that never ends would hold the whole run; raise them if the writer's chain grows
    for (let hop = 0; hop < 20; hop += 1) await Promise.resolve();
    const settledAtOnce = settled;
    setProject(whole);
    writer.observe('id-2');
    await settling;

    expect(settledAtOnce).toBe(true);
  });
});

describe('leaving the folder', () => {
  it('writes every waiting piece at once, without the pause', async () => {
    const { writer, folder } = aWriter();
    writer.changed('id-2');
    writer.changed('id-3');

    writer.writeNow();
    await writer.settled();

    expect(folder.finished.toSorted()).toEqual(['id-2', 'id-3']);
    expect(folder.writes.map(({ at }) => at)).toEqual([0, 0]);
  });

  it('writes a piece still being read as soon as its read ends', async () => {
    const timer = aFakeTimer();
    const reading = Promise.withResolvers<void>();
    const folder = aFakeFolder(timer, undefined, () => reading.promise);
    const { writer } = aWriter({ folder, timer });
    writer.changed('id-2');
    writer.observe('id-2');

    writer.writeNow();
    reading.resolve();
    await writer.settled();

    expect(folder.finished).toEqual(['id-2']);
  });

  it('writes a piece at once where it is added while leaving', async () => {
    const { writer, folder } = aWriter();
    writer.writeNow();

    writer.changed('id-2');
    await writer.settled();

    expect(folder.writes.map(({ piece, at }) => [piece.id, at])).toEqual([['id-2', 0]]);
  });

  it('writes text typed during a write as soon as that write ends', async () => {
    const timer = aFakeTimer();
    const { asked, release, folder } = aFolderHoldingItsWrites(timer);
    const { writer, project, setProject } = aWriter({ folder, timer });
    writer.changed('id-2');
    writer.writeNow();
    await asked;

    setProject(elaborate(project(), 'id-2', 'title', 'typed while the write was in flight'));
    writer.changed('id-2');
    release.resolve();
    await writer.settled();

    expect(folder.writes.map(({ at }) => at)).toEqual([0, 0]);
    expect(folder.files.get('item/Item 1.md')).toContain('typed while the write was in flight');
  });

  it('tries a write that fails once, and settles', async () => {
    const timer = aFakeTimer();
    const folder = aFakeFolder(timer, () => {
      throw new Error('the disk went away');
    });
    const { writer } = aWriter({ folder, timer });
    writer.changed('id-2');

    writer.writeNow();
    await writer.settled();

    expect(folder.writes).toHaveLength(1);
    expect(writer.stateOf('id-2')).toBe('waiting');
  });

  it('writes and records nothing once stopped, however long after', async () => {
    const timer = aFakeTimer();
    let refusing = true;
    const folder = aFakeFolder(timer, () => {
      if (refusing) throw new Error('the disk went away');
    });
    const { writer, changes } = aWriter({ folder, timer });
    writer.changed('id-2');
    writer.writeNow();
    await writer.settled();
    const recordedBefore = changes.length;
    refusing = false;

    writer.stop();
    writer.changed('id-3');
    writer.observe('id-3');
    timer.advance(20000);
    await writer.settled();

    expect(folder.writes).toHaveLength(1);
    expect(changes).toHaveLength(recordedBefore);
  });

  it('leaves no timer waiting where it is stopped during a write with a change still owed', async () => {
    const timer = aFakeTimer();
    const { asked, release, folder } = aFolderHoldingItsWrites(timer);
    const { writer } = aWriter({ folder, timer });
    writer.changed('id-2');
    timer.advance(2000);
    await asked;
    writer.changed('id-2');

    writer.stop();
    release.resolve();
    await writer.settled();

    expect(timer.fire()).toBe(false);
  });

  it('does not say a write failed where it is stopped before the failure', async () => {
    const timer = aFakeTimer();
    const { asked, release, folder } = aFolderHoldingItsWrites(timer);
    const couldNotWrite = vi.fn();
    const { writer } = aWriter({ folder, timer, couldNotWrite });
    writer.changed('id-2');
    timer.advance(2000);
    await asked;

    writer.stop();
    release.reject(new Error('the disk went away'));
    await writer.settled();

    expect(couldNotWrite).not.toHaveBeenCalled();
  });

  it('does not say it wrote again where it is stopped before the retry ends', async () => {
    const timer = aFakeTimer();
    const retried = Promise.withResolvers<void>();
    const release = Promise.withResolvers<void>();
    let attempts = 0;
    const folder = aFakeFolder(timer, () => {
      attempts += 1;
      if (attempts === 1) throw new Error('the disk went away');
      retried.resolve();
      return release.promise;
    });
    const wroteAgain = vi.fn();
    const { writer } = aWriter({ folder, timer, wroteAgain });
    writer.changed('id-2');
    timer.advance(2000);
    await writer.settled();
    timer.advance(2000);
    await retried.promise;

    writer.stop();
    release.resolve();
    await writer.settled();

    expect(folder.finished).toEqual(['id-2']);
    expect(wroteAgain).not.toHaveBeenCalled();
  });

  it('starts no write it was only preparing when it is stopped', async () => {
    const { writer, folder, changes } = aWriter();
    writer.changed('id-2');

    writer.writeNow();
    writer.stop();
    await writer.settled();

    expect(folder.writes).toEqual([]);
    expect(changes).toEqual([]);
  });

  it('starts no write whose digest was still being recorded when it is stopped', async () => {
    const recording = Promise.withResolvers<void>();
    const asked = Promise.withResolvers<void>();
    const { writer, folder } = aWriter({
      record: () => {
        asked.resolve();
        return recording.promise;
      },
    });
    writer.changed('id-2');
    writer.writeNow();
    await asked.promise;

    writer.stop();
    recording.resolve();
    await writer.settled();

    expect(folder.writes).toEqual([]);
  });
});
