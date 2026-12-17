import { definePlugin, defineRule } from 'vite-plus/lint/plugins';
import { showsAnAttribute, theAppWordsComeFromTheStrings } from '../lint/words-from-the-strings.ts';

const showsWords = new Set(showsAnAttribute);
const aWord = /\p{L}/u;
const anAttribute = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]*))/g;

// shortcut: a word built inside a binding (${'Close'}), written under another name for the tag (h`…`), or in a comment node, passes; add a check over the module's imports and the comment nodes when one slips through.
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
    const end = source.indexOf('>', at);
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
        if (!wordsShownInTemplate(node.quasi.quasis.map((quasi) => quasi.value.raw))) return;
        context.report({ node, messageId: 'words' });
      },
    };
  },
});

export default definePlugin({
  meta: { name: 'templates' },
  rules: { words: rule },
});
