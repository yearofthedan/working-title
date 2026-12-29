import { describe, expect, it, vi } from 'vite-plus/test';
import { vitestBrowserDriver } from '../test-helpers/vitest-browser.driver';
import type { FolderConnection, Reconnecting } from './folder-connection.dom';
import { folderConnectionWriterOn } from './folder-connection.dsl';
import { mountTheFolderConnection } from './folder-connection.harness';
import { theFolderConnection } from './folder-connection.page-object';

const writer = folderConnectionWriterOn(vitestBrowserDriver());

const notConnected = (title: string): string =>
  `${title}’s folder isn’t connected. Your changes are kept in this browser until you reconnect it. Reconnect… ` +
  'Your browser will ask. If it offers to allow this on every visit, choose that so you aren’t asked again.';

const refused =
  'Editing The Ferryman’s folder wasn’t allowed, so your changes are kept in this browser. Close the app and open it again to reconnect.';

const answering = (
  ...answers: Reconnecting[]
): FolderConnection & { readonly asked: () => number } => {
  const reconnect = vi.fn(async (): Promise<Reconnecting> => answers.shift() ?? 'unanswered');
  return {
    title: 'The Ferryman',
    refused: false,
    projectsFolder: 'Writing',
    folder: 'The Ferryman',
    reconnect,
    asked: () => reconnect.mock.calls.length,
  };
};

describe('the line saying the project’s folder isn’t connected', () => {
  it('names the project, says the changes are kept in the browser, and offers to reconnect', async () => {
    mountTheFolderConnection(answering());

    await expect
      .element(theFolderConnection().line)
      .toHaveTextContent(notConnected('The Ferryman'));
    await expect.element(theFolderConnection().reconnect).toBeInTheDocument();
  });

  it('names a project with no title as an untitled project', async () => {
    mountTheFolderConnection({ ...answering(), title: '' });

    await expect
      .element(theFolderConnection().line)
      .toHaveTextContent(notConnected('Untitled project'));
  });

  it('goes once reconnecting connects the folder', async () => {
    const connection = answering('connected');
    mountTheFolderConnection(connection);

    await writer.clicksReconnect();

    await expect.element(theFolderConnection().line).not.toBeInTheDocument();
    expect(connection.asked()).toBe(1);
  });

  it('goes where the folder is not there once the browser allows it', async () => {
    mountTheFolderConnection(answering('missing'));

    await writer.clicksReconnect();

    await expect.element(theFolderConnection().line).not.toBeInTheDocument();
  });

  it('says how to reconnect, and offers no button, where the writer does not allow it', async () => {
    mountTheFolderConnection(answering('refused'));

    await writer.clicksReconnect();

    await expect.element(theFolderConnection().line).toHaveTextContent(refused);
    await expect.element(theFolderConnection().reconnect).not.toBeInTheDocument();
  });

  it('stays, and asks again on the next click, where the writer closes the browser’s question', async () => {
    const connection = answering('unanswered', 'connected');
    mountTheFolderConnection(connection);

    await writer.clicksReconnect();
    await expect.element(theFolderConnection().reconnect).toBeEnabled();
    await expect
      .element(theFolderConnection().line)
      .toHaveTextContent(notConnected('The Ferryman'));
    await writer.clicksReconnect();

    await expect.element(theFolderConnection().line).not.toBeInTheDocument();
    expect(connection.asked()).toBe(2);
  });

  it('says where to put the folder back where it isn’t there once the browser allows it', async () => {
    mountTheFolderConnection(answering('not-found'));

    await writer.clicksReconnect();

    await expect
      .element(theFolderConnection().line)
      .toHaveTextContent(
        'Couldn’t find The Ferryman’s folder in Writing. Your changes are kept in this browser. If the folder was moved or renamed, put it back as “The Ferryman”, then open the project again from Your projects.',
      );
    await expect.element(theFolderConnection().reconnect).not.toBeInTheDocument();
  });

  it('says how to reconnect from the start where the browser has already refused', async () => {
    mountTheFolderConnection({ ...answering(), refused: true });

    await expect.element(theFolderConnection().line).toHaveTextContent(refused);
    await expect.element(theFolderConnection().reconnect).not.toBeInTheDocument();
  });

  it('asks only once while the browser’s question is open', async () => {
    const asked = Promise.withResolvers<Reconnecting>();
    const reconnect = vi.fn(() => asked.promise);
    mountTheFolderConnection({ ...answering(), reconnect });

    await writer.clicksReconnect();

    await expect.element(theFolderConnection().reconnect).toBeDisabled();
    asked.resolve('connected');
    await expect.element(theFolderConnection().line).not.toBeInTheDocument();
    expect(reconnect).toHaveBeenCalledOnce();
  });
});
