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

export interface Copied {
  readonly name: string;
  readonly content: Blob | string;
}

export interface FakeFolder {
  readonly folder: ProjectFolder;
  readonly writes: Written[];
  readonly copies: Copied[];
  readonly files: Map<string, string>;
  readonly bytes: Map<string, Uint8Array<ArrayBuffer>>;
  readonly finished: string[];
  readonly oneFinished: Promise<void>;
}

export const aFakeFolder = (
  timer: FakeTimer,
  gate: (piece: PieceDocument) => Promise<void> | void = () => undefined,
  gateRead: (directory: string, stem: string) => Promise<void> | void = () => undefined,
  gateCopy: (directory: string, stem: string, label: string) => Promise<void> | void = () =>
    undefined,
): FakeFolder => {
  const writes: Written[] = [];
  const copies: Copied[] = [];
  const files = new Map<string, string>();
  const bytes = new Map<string, Uint8Array<ArrayBuffer>>();
  const finished: string[] = [];
  const first = Promise.withResolvers<void>();

  const keyOf = (directory: string, stem: string): string => `${directory}/${stem}.md`;

  const textAt = (key: string): string | undefined => {
    const raw = bytes.get(key);
    return raw === undefined ? files.get(key) : new TextDecoder().decode(raw);
  };

  const aFreeName = (directory: string, name: string): string => {
    for (let number = 1; ; number += 1) {
      const candidate = number === 1 ? name : `${name} ${number}`;
      const asked = keyOf(directory, candidate).toLowerCase();
      const taken = [...files.keys(), ...bytes.keys()].some((key) => key.toLowerCase() === asked);
      if (!taken) return candidate;
    }
  };

  return {
    writes,
    copies,
    files,
    bytes,
    finished,
    oneFinished: first.promise,
    folder: {
      write: async (piece, ours) => {
        const text = pieceFileText(piece);
        const key = keyOf(piece.directory, piece.stem);
        const gave = await digestOf(text);
        const held = textAt(key);
        writes.push({ piece, ours, text, at: timer.now(), gave });
        if (held !== undefined && !ours.includes(await digestOf(held))) {
          throw new FolderFileNotOurs(`${key} holds text this app did not write`);
        }
        await gate(piece);
        bytes.delete(key);
        files.set(key, text);
        finished.push(piece.id);
        first.resolve();
        return gave;
      },

      read: async (directory, stem) => {
        await gateRead(directory, stem);
        const key = keyOf(directory, stem);
        const raw = bytes.get(key);
        if (raw !== undefined) return new Blob([raw]);
        const text = files.get(key);
        return text === undefined ? undefined : new Blob([text]);
      },

      keepCopy: async (directory, stem, label, content) => {
        const name = aFreeName(directory, `${stem} (${label})`);
        await gateCopy(directory, stem, label);
        copies.push({ name, content });
        const key = keyOf(directory, name);
        bytes.delete(key);
        files.set(key, typeof content === 'string' ? content : await content.text());
        return `${name}.md`;
      },
    },
  };
};
