import {
  FolderFileNotOurs,
  type PieceDocument,
  type ProjectFolder,
} from '../../ports/projects-folder';
import { digestOf, pieceFileText } from '../../ports/piece-file';
import type { FakeTimer } from './fake-timer';

export interface Written {
  readonly piece: PieceDocument;
  readonly ours: readonly string[];
  readonly text: string;
  readonly at: number;
  readonly gave: string;
}

export interface FakeFolder {
  readonly folder: ProjectFolder;
  readonly writes: Written[];
  readonly files: Map<string, string>;
  readonly finished: string[];
  readonly oneFinished: Promise<void>;
}

export const aFakeFolder = (
  timer: FakeTimer,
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
