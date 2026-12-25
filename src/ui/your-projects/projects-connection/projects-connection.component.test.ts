import { describe, expect, it, vi } from 'vite-plus/test';
import { vitestBrowserDriver } from '../../test-helpers/vitest-browser.driver';
import type { ProjectsConnectionHooks, Reconnecting } from './projects-connection.dom';
import { projectsConnectionWriterOn } from './projects-connection.dsl';
import { mountTheProjectsConnection } from './projects-connection.harness';
import { theProjectsConnection } from './projects-connection.page-object';

const writer = projectsConnectionWriterOn(vitestBrowserDriver());

const notConnected =
  'Writing isn’t connected, so only the projects kept in this browser are listed. Reconnect… ' +
  'Your browser will ask. If it offers to allow this on every visit, choose that so you aren’t asked again.';

const refused =
  'You didn’t allow working-title to edit Writing, so only the projects kept in this browser are listed. Close working-title and open it again to reconnect.';

const disconnected = (
  reconnect: () => Promise<Reconnecting> = async () => 'unanswered',
): ProjectsConnectionHooks => ({ kind: 'disconnected', name: 'Writing', reconnect });

describe('the line saying the projects folder isn’t connected', () => {
  it('names the folder, says which projects are listed, and offers to reconnect', async () => {
    mountTheProjectsConnection(disconnected());

    await expect.element(theProjectsConnection().line).toHaveTextContent(notConnected);
    await expect.element(theProjectsConnection().reconnect).toBeInTheDocument();
  });

  it('says how to reconnect from the start where the browser has already refused', async () => {
    mountTheProjectsConnection({ kind: 'refused', name: 'Writing' });

    await expect.element(theProjectsConnection().line).toHaveTextContent(refused);
    await expect.element(theProjectsConnection().reconnect).not.toBeInTheDocument();
  });

  it('says how to reconnect, and offers no button, where the writer does not allow it', async () => {
    mountTheProjectsConnection(disconnected(async () => 'refused'));

    await writer.reconnectsTheProjectsFolder();

    await expect.element(theProjectsConnection().line).toHaveTextContent(refused);
    await expect.element(theProjectsConnection().reconnect).not.toBeInTheDocument();
  });

  it('stays, with the focus on Reconnect, where the writer closes the browser’s question', async () => {
    const reconnect = vi.fn(async (): Promise<Reconnecting> => 'unanswered');
    mountTheProjectsConnection(disconnected(reconnect));

    await writer.reconnectsTheProjectsFolder();
    await expect.poll(() => reconnect.mock.calls.length).toBe(1);

    await expect.element(theProjectsConnection().line).toHaveTextContent(notConnected);
    await expect.element(theProjectsConnection().reconnect).toHaveFocus();

    await writer.reconnectsTheProjectsFolder();

    await expect.poll(() => reconnect.mock.calls.length).toBe(2);
  });

  it('asks only once while the browser’s question is open', async () => {
    const asked = Promise.withResolvers<Reconnecting>();
    const reconnect = vi.fn(() => asked.promise);
    mountTheProjectsConnection(disconnected(reconnect));

    await writer.reconnectsTheProjectsFolder();
    await writer.reconnectsTheProjectsFolder();
    asked.resolve('refused');

    await expect.element(theProjectsConnection().line).toHaveTextContent(refused);
    expect(reconnect).toHaveBeenCalledOnce();
  });
});

describe('the line saying the projects folder couldn’t be opened', () => {
  it.each([
    [
      'names the folder',
      'Writing',
      'working-title couldn’t open Writing, so only the projects kept in this browser are listed.',
    ],
    [
      'says there is none where the app kept no folder',
      undefined,
      'working-title has no projects folder, so only the projects kept in this browser are listed.',
    ],
  ])('%s, and offers no Reconnect', async (_, name, line) => {
    mountTheProjectsConnection({ kind: 'unlisted', name });

    await expect.element(theProjectsConnection().line).toHaveTextContent(line);
    await expect.element(theProjectsConnection().reconnect).not.toBeInTheDocument();
  });
});
