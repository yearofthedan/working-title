import {
  aChosenFolderAt,
  anEmptyFolderNamed,
  theFolderAt,
  writingIn,
} from '../../test-helpers/folders/folders';
import { settleTheWriting } from './settling';

export const theProjectsFolderName = 'Writing';

export const theProjectsFolder = async (): Promise<FileSystemDirectoryHandle> =>
  await theFolderAt([theProjectsFolderName]);

const copiedInto = async (
  from: FileSystemDirectoryHandle,
  to: FileSystemDirectoryHandle,
): Promise<void> => {
  for await (const entry of from.values()) {
    if (entry instanceof FileSystemDirectoryHandle) {
      await copiedInto(entry, await to.getDirectoryHandle(entry.name, { create: true }));
    } else if (entry instanceof FileSystemFileHandle) {
      await writingIn(to, entry.name, await (await entry.getFile()).text());
    }
  }
};

export const theProjectsFolderMovedTo = async (name: string): Promise<void> => {
  await copiedInto(await theProjectsFolder(), await anEmptyFolderNamed(name));
  const root = await navigator.storage.getDirectory();
  await root.removeEntry(theProjectsFolderName, { recursive: true });
};

export const aFolderHoldingProjects = async (
  name: string,
  titles: readonly string[],
): Promise<void> => {
  await anEmptyFolderNamed(name);
  const projects = await aChosenFolderAt(name);
  for (const title of titles) await projects.start(title);
};

export const aFileCopiedAsAnotherPieces = async (
  project: string,
  directory: string,
  from: string,
  to: string,
): Promise<void> => {
  await settleTheWriting();
  const folder = await theFolderAt([theProjectsFolderName, project, directory]);
  const text = await (await (await folder.getFileHandle(`${from}.md`)).getFile()).text();
  await writingIn(folder, `${to}.md`, text.replace(/^id: .*$/m, `id: "${crypto.randomUUID()}"`));
};

const rewritingThePieceFile = async (
  project: string,
  directory: string,
  stem: string,
  changed: (text: string) => string,
): Promise<void> => {
  await settleTheWriting();
  const folder = await theFolderAt([theProjectsFolderName, project, directory]);
  const name = `${stem}.md`;
  const file = await (await folder.getFileHandle(name)).getFile();
  await writingIn(folder, name, changed(await file.text()));
};

export const thePieceFileChangedToRead = async (
  project: string,
  directory: string,
  stem: string,
  label: string,
  text: string,
): Promise<void> =>
  await rewritingThePieceFile(project, directory, stem, (held) => {
    const lines = held.split('\n');
    const at = lines.indexOf(`## ${label}`);
    if (at === -1) throw new Error(`${stem}.md holds no facet headed ${label}`);
    const next = lines.findIndex((line, index) => index > at && line.startsWith('## '));
    return [...lines.slice(0, at + 1), text, ...lines.slice(next === -1 ? at + 1 : next)].join(
      '\n',
    );
  });

export const thePieceFileReplacedWith = async (
  project: string,
  directory: string,
  stem: string,
  text: string,
): Promise<void> => await rewritingThePieceFile(project, directory, stem, () => `${text}\n`);

export const aHeadingAddedToThePieceFile = async (
  project: string,
  directory: string,
  stem: string,
  heading: string,
): Promise<void> =>
  await rewritingThePieceFile(project, directory, stem, (held) => `${held}## ${heading}\n`);

export const theProjectFolderRenamed = async (from: string, to: string): Promise<void> => {
  const projects = await theProjectsFolder();
  await copiedInto(
    await projects.getDirectoryHandle(from),
    await projects.getDirectoryHandle(to, { create: true }),
  );
  await projects.removeEntry(from, { recursive: true });
};
