import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';

const theStringsFile = "The app's words come from the strings file";

const declarations = [
  'declare const html: (strings: TemplateStringsArray, ...values: unknown[]) => string;',
  'declare const svg: (strings: TemplateStringsArray, ...values: unknown[]) => string;',
  'declare const id: string;',
];

const samples: Record<string, string> = {};
const refusalRows: [string, string][] = [];
const passRows: [string, string][] = [];

const sampleOf = (...lines: string[]) => [...declarations, ...lines, ''].join('\n');

const refused = (what: string, file: string, ...lines: string[]) => {
  samples[file] = sampleOf(...lines);
  refusalRows.push([what, file]);
};

const allowed = (what: string, file: string, ...lines: string[]) => {
  samples[file] = sampleOf(...lines);
  passRows.push([what, file]);
};

refused(
  'a word written in a template',
  'word-in-a-template.dom.ts',
  'export const markUp = html`<p>Close</p>`;',
);
refused(
  'a word written after a binding in a template',
  'word-after-a-binding.dom.ts',
  'export const markUp = html`<p>${id} Close</p>`;',
);
refused(
  'a word in an attribute that shows it',
  'word-in-a-showing-attribute.dom.ts',
  'export const markUp = html`<p aria-label="Close"></p>`;',
);
allowed(
  'a template of elements and bindings, with no word of its own',
  'bindings-in-a-template.dom.ts',
  'export const markUp = html`<p class="card">${id}</p>`;',
);
allowed(
  'an svg template whose attributes show no words',
  'attributes-in-an-svg-template.dom.ts',
  'export const markUp = svg`<path fill="none" d="${id}"></path>`;',
);

let dir: string;
const refusals = new Map<string, string[]>();

beforeAll(() => {
  dir = mkdtempSync('src/ui/lint-sample-');
  const files = Object.entries(samples).map(([file, content]) => {
    const path = join(dir, file);
    writeFileSync(path, content);
    return path;
  });
  const run = spawnSync('vp', ['lint', '--format', 'json', ...files], { encoding: 'utf8' });
  const { diagnostics }: { diagnostics: { code: string; filename: string; message: string }[] } =
    JSON.parse(run.stdout);
  for (const { code, filename, message } of diagnostics) {
    if (code === 'templates(words)')
      refusals.set(filename, [...(refusals.get(filename) ?? []), message]);
  }
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('a word a *.dom.ts writes in a template', { timeout: 60_000 }, () => {
  it.each(refusalRows)('%s fails lint, pointing at the strings file', (_what, file) => {
    expect(refusals.get(join(dir, file)) ?? []).toEqual([expect.stringContaining(theStringsFile)]);
  });

  it.each(passRows)('%s passes lint', (_what, file) => {
    expect(refusals.get(join(dir, file)) ?? []).toEqual([]);
  });
});
