import { helpIcon } from '../../icons/help.dom';
import { html, nothing } from '../../markup/lit';
import { rootOf } from '../../markup/render-template.dom';
import './help-line.css';

interface HelpedField {
  readonly fieldId: string;
  readonly label: string;
  readonly guidance?: string | undefined;
}

export interface HelpLine {
  readonly element: HTMLElement;
  describe(field: HTMLElement, described: boolean): void;
  show(shown: boolean): void;
}

export const renderHelpLine = ({ fieldId, label, guidance }: HelpedField): HelpLine => {
  const element = rootOf(
    html`<div class="name-line">
      <label for=${fieldId}>${label}</label>
      ${
        guidance === undefined
          ? nothing
          : html`<p class="help" id="${fieldId}-help" hidden>${helpIcon()}${guidance}</p>`
      }
    </div>`,
    HTMLDivElement,
  );
  const line = element.querySelector<HTMLElement>('.help');
  if (line === null) return { element, describe: () => undefined, show: () => undefined };

  return {
    element,
    describe: (field, described) => {
      if (described) field.setAttribute('aria-describedby', line.id);
      else field.removeAttribute('aria-describedby');
    },
    show: (shown) => {
      line.hidden = !shown;
    },
  };
};
