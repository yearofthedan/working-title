import { svg } from '../markup/lit';
import { rootOf } from '../markup/render-template.dom';

export const helpIcon = (): SVGSVGElement =>
  rootOf(
    svg`<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path
        d="M5.8 11.2C5.8 9.8 3.6 8.9 3.6 6.1a4.4 4.4 0 0 1 8.8 0c0 2.8-2.2 3.7-2.2 5.1zM6.2 13.2h3.6M7 15h2"
        fill="none"
        stroke="currentColor"
        stroke-width="1.4"
        stroke-linecap="round"
        stroke-linejoin="round"
      ></path>
    </svg>`,
    SVGSVGElement,
  );
