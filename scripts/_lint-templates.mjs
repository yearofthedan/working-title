import { definePlugin, defineRule } from 'vite-plus/lint/plugins';
import { showsAnAttribute, theAppWordsComeFromTheStrings } from '../lint/words-from-the-strings.ts';

export { showsAnAttribute };

const showsWords = new Set(showsAnAttribute);
const aWord = /\p{L}/u;
const anAttribute = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]*))/g;

const tagEnd = (source, at) => {
  let quote = '';
  for (let index = at; index < source.length; index += 1) {
    const character = source[index];
    if (quote !== '') {
      if (character === quote) quote = '';
    } else if (character === '"' || character === "'") quote = character;
    else if (character === '>') return index;
  }
  return -1;
};

// shortcut: a word built in a binding, under another tag name, or in a comment node passes, upgrade when one slips through
const wordsShownInTemplate = (quasis) => {
  const source = quasis.join('\u0000');
  let at = 0;
  while (at < source.length) {
    if (source[at] !== '<') {
      const tag = source.indexOf('<', at);
      const stop = tag === -1 ? source.length : tag;
      if (aWord.test(source.slice(at, stop))) return true;
      at = stop;
      continue;
    }
    const end = tagEnd(source, at);
    const tag = source.slice(at + 1, end === -1 ? source.length : end);
    for (const [, name, doubleQuoted, singleQuoted, bare] of tag.matchAll(anAttribute)) {
      if (showsWords.has(name.toLowerCase()) && aWord.test(doubleQuoted ?? singleQuoted ?? bare))
        return true;
    }
    at = end === -1 ? source.length : end + 1;
  }
  return false;
};

const rule = defineRule({
  meta: { messages: { words: theAppWordsComeFromTheStrings } },
  create(context) {
    return {
      TaggedTemplateExpression(node) {
        if (node.tag.type !== 'Identifier') return;
        if (node.tag.name !== 'html' && node.tag.name !== 'svg') return;
        const quasis = node.quasi.quasis.map((quasi) => quasi.value.cooked ?? quasi.value.raw);
        if (!wordsShownInTemplate(quasis)) return;
        context.report({ node, messageId: 'words' });
      },
    };
  },
});

export default definePlugin({
  meta: { name: 'templates' },
  rules: { words: rule },
});
