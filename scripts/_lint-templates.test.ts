import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';
// @ts-expect-error the plugin beside it is plain JavaScript, so it has no types
import { showsAnAttribute } from './_lint-templates.mjs';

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
for (const name of showsAnAttribute)
  refused(
    `a word in the ${name} attribute of a template`,
    `word-in-${name}.dom.ts`,
    `export const markUp = html\`<p ${name}="Close"></p>\`;`,
  );
refused(
  'a word in a single-quoted attribute that shows it',
  'word-in-a-single-quoted-attribute.dom.ts',
  "export const markUp = html`<p aria-label='Close'></p>`;",
);
refused(
  'a word in an unquoted attribute that shows it',
  'word-in-an-unquoted-attribute.dom.ts',
  'export const markUp = html`<p aria-label=Close></p>`;',
);
refused(
  'a word in an attribute on a tag written over several lines',
  'word-in-a-multi-line-tag.dom.ts',
  'export const markUp = html`<p\n  aria-label="Close"\n></p>`;',
);
refused(
  'a word beside a binding in an attribute that shows it',
  'word-beside-a-binding.dom.ts',
  'export const markUp = html`<p aria-label="${id} Close"></p>`;',
);
refused(
  'a word written in an inner template alone',
  'word-in-an-inner-template.dom.ts',
  'export const markUp = html`<section>${html`<p>Close</p>`}</section>`;',
);
refused(
  'a word written in the text of an svg template',
  'word-in-an-svg-template.dom.ts',
  'export const markUp = svg`<text>Close</text>`;',
);
allowed(
  'a template of elements and bindings, with no word of its own',
  'bindings-in-a-template.dom.ts',
  'export const markUp = html`<p class="card">${id}</p>`;',
);
allowed(
  'an attribute that shows a binding alone',
  'binding-in-a-showing-attribute.dom.ts',
  'export const markUp = html`<p aria-label="${id}"></p>`;',
);
allowed(
  'an svg template whose attributes show no words',
  'attributes-in-an-svg-template.dom.ts',
  'export const markUp = svg`<path fill="none" d="${id}"></path>`;',
);
allowed(
  'a tag whose quoted attribute value holds a tag end',
  'tag-end-in-an-attribute.dom.ts',
  'export const markUp = html`<p data-x="a>b"></p>`;',
);
allowed(
  'an escape in a template, read as what it renders',
  'an-escape-in-a-template.dom.ts',
  'export const markUp = html`<p>\\n</p>`;',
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
