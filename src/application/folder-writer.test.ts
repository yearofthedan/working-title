import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vite-plus/test';
import { branch, elaborate, newProject, recorded, type Project } from '../domain/project';
import { FolderFileNotOurs, type PieceDocument } from '../ports/projects-folder';
import { digestOf, pieceFileText } from '../ports/piece-file';
import { ids } from '../test-helpers/seed/ids';
import { toyMethod } from '../test-helpers/seed/toy-method';
import { folderWriter, type Timer, type WriteChange } from './folder-writer';
import type { ProjectFolder } from './projects-folder';

const theItem = toyMethod.rootDefinition.childDefinition!;

const aProjectWithTwoItems = (): Project =>
  branch(branch(newProject(toyMethod, ids()), 'id-1', theItem, 'id-2'), 'id-1', theItem, 'id-3');

const aFakeTimer = (): Timer & { readonly advance: (ms: number) => void } => {
  let at = 0;
  let made = 0;
  const armed = new Map<number, { readonly at: number; readonly run: () => void }>();
  return {
    now: () => at,
    after: (ms, run) => {
      const id = (made += 1);
      armed.set(id, { at: at + ms, run });
      return () => armed.delete(id);
    },
    advance: (ms) => {
      const until = at + ms;
      for (;;) {
        const due = [...armed]
          .filter(([, one]) => one.at <= until)
          .sort(([, one], [, other]) => one.at - other.at)[0];
        if (due === undefined) break;
        armed.delete(due[0]);
        at = due[1].at;
        due[1].run();
      }
      at = until;
    },
  };
};

interface Written {
  readonly piece: PieceDocument;
  readonly ours: readonly string[];
  readonly text: string;
  readonly at: number;
  readonly gave: string;
}

interface FakeFolder {
  readonly folder: ProjectFolder;
  readonly writes: Written[];
  readonly files: Map<string, string>;
  readonly finished: string[];
  readonly oneFinished: Promise<void>;
}

const aFolder = (
  timer: Timer,
  gate: (piece: PieceDocument) => Promise<void> | void = () => undefined,
): FakeFolder => {
  const writes: Written[] = [];
  const files = new Map<string, string>();
  const finished: string[] = [];
  const first = Promise.withResolvers<void>();
  return {
    writes,
    files,
    finished,
    oneFinished: first.promise,
    folder: {
      write: async (piece, ours) => {
        const text = pieceFileText(piece);
        const key = `${piece.directory}/${piece.stem}.md`;
        const gave = await digestOf(text);
        const held = files.get(key);
        writes.push({ piece, ours, text, at: timer.now(), gave });
        if (held !== undefined && !ours.includes(await digestOf(held))) {
          throw new FolderFileNotOurs(`${key} holds text this app did not write`);
        }
        await gate(piece);
        files.set(key, text);
        finished.push(piece.id);
        first.resolve();
        return gave;
      },
    },
  };
};

const aWriter = (
  options: {
    readonly folder?: FakeFolder;
    readonly timer?: Timer & { readonly advance: (ms: number) => void };
    readonly project?: Project;
    readonly record?: (change: WriteChange) => Promise<void>;
  } = {},
) => {
  let project = options.project ?? aProjectWithTwoItems();
  const timer = options.timer ?? aFakeTimer();
  const folder = options.folder ?? aFolder(timer);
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
    folder = aFolder(timer, async (piece) => {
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
      const folder = aFolder(timer, async () => {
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
    const folder = aFolder(timer, () => {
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

  it('records the pending digest before the write, and the written digest after it', async () => {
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
  it('marks the piece failed where the file holds text the app did not write, and leaves the other pieces writing', async () => {
    const { writer, folder, timer } = aWriter();
    folder.files.set('item/Item 1.md', 'the writer’s own text');

    writer.changed('id-2');
    writer.changed('id-3');
    timer.advance(2000);
    await writer.settled();

    expect(writer.stateOf('id-2')).toBe('failed');
    expect(writer.stateOf('id-3')).toBe('written');
    expect(folder.files.get('item/Item 1.md')).toBe('the writer’s own text');

    writer.changed('id-2');
    timer.advance(10000);
    await writer.settled();
    expect(folder.writes.filter(({ piece }) => piece.id === 'id-2')).toHaveLength(1);
  });

  it.each([
    ['a name the platform refuses', new TypeError('the platform refuses that name')],
    ['a file the platform holds a folder at', new DOMException('held', 'TypeMismatchError')],
  ])('marks the piece failed where the write fails with %s', async (_, refused) => {
    const timer = aFakeTimer();
    const folder = aFolder(timer, () => {
      throw refused;
    });
    const { writer } = aWriter({ folder, timer });

    writer.changed('id-2');
    timer.advance(2000);
    await writer.settled();

    expect(writer.stateOf('id-2')).toBe('failed');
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
    const folder = aFolder(timer, () => {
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
    const folder = aFolder(timer, () => {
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
    const folder = aFolder(timer);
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
    const folder = aFolder(timer);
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
});
