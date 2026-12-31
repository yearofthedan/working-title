import { svg } from '../markup/lit';
import { rootOf } from '../markup/render-template.dom';

export const foldIcon = (): SVGSVGElement =>
  rootOf(
    svg`<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path
        d="M4 6l4 4 4-4"
        fill="none"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linecap="round"
        stroke-linejoin="round"
      ></path>
    </svg>`,
    SVGSVGElement,
  );
