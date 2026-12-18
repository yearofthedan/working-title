import { svg } from '../markup/lit';
import { rootOf } from '../markup/render-template.dom';

export const errorIcon = (): SVGSVGElement =>
  rootOf(
    svg`<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.5"></circle>
      <line x1="8" y1="4.5" x2="8" y2="8.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></line>
      <circle cx="8" cy="11.25" r="1.1" fill="currentColor"></circle>
    </svg>`,
    SVGSVGElement,
  );
