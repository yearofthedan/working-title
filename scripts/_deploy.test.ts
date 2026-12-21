import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';
// @ts-expect-error the publisher is plain JavaScript, so it has no types
import { publish } from './_deploy.mjs';

type Call = { url: string; method: string; body: string };

const digestOf = (text: string) => createHash('sha1').update(text).digest('hex');
const log = () => undefined;
let dist: string;
let calls: Call[];

beforeAll(() => {
  dist = mkdtempSync(join(tmpdir(), 'deploy-sample-'));
  mkdirSync(join(dist, 'assets'));
  writeFileSync(join(dist, 'index.html'), '<!doctype html>');
  writeFileSync(join(dist, 'assets', 'app.js'), 'console.log(1)');
});

afterAll(() => rmSync(dist, { recursive: true, force: true }));

const answers = (required: string[]) => {
  return async (url: string, init: { method: string; body: string }) => {
    calls.push({ url, method: init.method, body: String(init.body) });
    const body = init.method === 'POST' ? { id: 'deploy-1', required } : {};
    return new Response(JSON.stringify(body), { status: 200 });
  };
};

const args = (send: unknown) => ({
  dir: dist,
  siteId: 'site-1',
  token: 'token-1',
  api: 'https://api.example/v1',
  send,
  log,
});

describe('deploy/publish', { timeout: 30_000 }, () => {
  it('sends a digest of every file, then uploads the files the API asks for by digest', async () => {
    calls = [];
    const created = await publish(args(answers([digestOf('console.log(1)')])));

    expect(created.id).toBe('deploy-1');
    const sent = JSON.parse(calls[0].body);
    expect(sent.draft).toBe(false);
    expect(sent.files).toEqual({
      '/index.html': digestOf('<!doctype html>'),
      '/assets/app.js': digestOf('console.log(1)'),
    });
    expect(calls.map((call) => call.url)).toEqual([
      'https://api.example/v1/sites/site-1/deploys',
      'https://api.example/v1/deploys/deploy-1/files/assets/app.js',
    ]);
    expect(calls[1].method).toBe('PUT');
    expect(calls[1].body).toBe('console.log(1)');
  });

  it('uploads nothing when the API asks for nothing', async () => {
    calls = [];
    await publish(args(answers([])));

    expect(calls).toHaveLength(1);
  });

  it('refuses when the API asks for a digest that is not in the directory', async () => {
    calls = [];
    const send = answers(['907d14fb3af2b0d4f18c2d46abe8aedce17367bd']);

    await expect(publish(args(send))).rejects.toThrow('907d14fb3af2b0d4f18c2d46abe8aedce17367bd');
  });

  it('refuses when the API answers with an error, naming what it said', async () => {
    const send = async () => new Response('Missing site', { status: 401 });

    await expect(publish(args(send))).rejects.toThrow('401: Missing site');
  });
});
