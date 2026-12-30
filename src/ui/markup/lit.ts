import type { TemplateResult } from 'lit-html';
import { html as staticHtml, unsafeStatic } from 'lit-html/static.js';

export { html, nothing, render, svg } from 'lit-html';

export const headingFor = (level: number, content: unknown): TemplateResult => {
  const heading = unsafeStatic(`h${level + 2}`);
  return staticHtml`<${heading}>${content}</${heading}>`;
};
