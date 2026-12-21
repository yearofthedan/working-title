import { createHash } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const defaultApi = 'https://api.netlify.com/api/v1';

const pathsUnder = async (dir, prefix = '') => {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await pathsUnder(path, `${prefix}${entry.name}/`)));
    else found.push(`${prefix}${entry.name}`);
  }
  return found;
};

const digestsIn = async (dir) => {
  const digests = {};
  for (const path of await pathsUnder(dir)) {
    digests[`/${path}`] = createHash('sha1')
      .update(await readFile(join(dir, path)))
      .digest('hex');
  }
  return digests;
};

const ask = async (send, url, token, init) => {
  const answer = await send(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, ...init.headers },
  });
  if (!answer.ok) {
    throw new Error(`${init.method} ${url} answered ${answer.status}: ${await answer.text()}`);
  }
  return answer.json();
};

export const publish = async ({
  dir,
  siteId,
  token,
  api = defaultApi,
  send = fetch,
  log = console.log,
}) => {
  const digests = await digestsIn(dir);
  const created = await ask(send, `${api}/sites/${siteId}/deploys`, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ draft: false, files: digests }),
  });

  const paths = new Map(Object.entries(digests).map(([path, digest]) => [digest, path]));
  const required = created.required ?? [];
  for (const digest of required) {
    const path = paths.get(digest);
    if (path === undefined) {
      throw new Error(`the API asked for ${digest}, which is not one of the files sent`);
    }
    await ask(send, `${api}/deploys/${created.id}/files${path}`, token, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: await readFile(join(dir, path.replace(/^\//, ''))),
    });
  }

  log(`published ${required.length} files as deploy ${created.id}`);
  return created;
};

if (
  process.argv[1] !== undefined &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const siteId = process.env.NETLIFY_SITE_ID;
  const token = process.env.NETLIFY_AUTH_TOKEN;

  if (!siteId || !token) {
    console.error('error: NETLIFY_SITE_ID and NETLIFY_AUTH_TOKEN say which site to publish to');
    process.exit(1);
  }

  const [dir = 'dist', ...rest] = process.argv.slice(2);
  if (rest.length > 0) {
    console.error('error: deploy takes one directory to publish');
    process.exit(1);
  }

  try {
    await publish({ dir, siteId, token });
  } catch (error) {
    console.error(`error: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
