import { describe, expect, it } from 'vite-plus/test';
import { html, svg } from './lit';
import { rootOf } from './render-template.dom';

describe('the root of a rendered template', () => {
  it('narrows an svg result to an element of the svg namespace', () => {
    const root = rootOf(svg`<circle r="4"></circle>`, SVGCircleElement);

    expect(root.namespaceURI).toBe('http://www.w3.org/2000/svg');
    expect(root.localName).toBe('circle');
  });

  it('gives back the element an html result builds', () => {
    const root = rootOf(html`<fieldset><legend>Close</legend></fieldset>`, HTMLFieldSetElement);

    expect(root).toBeInstanceOf(HTMLFieldSetElement);
    expect(root.localName).toBe('fieldset');
  });

  it('refuses a result whose root is another type', () => {
    expect(() => rootOf(html`<p>Close</p>`, SVGElement)).toThrow(
      "SVGElement expected the template's root, which was P",
    );
  });

  it('names nothing when the template builds no element', () => {
    expect(() => rootOf(html``, HTMLElement)).toThrow(
      "HTMLElement expected the template's root, which was nothing",
    );
  });
});
