import { foldIcon } from '../toolkit/icons/fold.dom';
import { helpIcon } from '../toolkit/icons/help.dom';
import { html, render } from '../toolkit/markup/lit';
import { rootOf } from '../toolkit/markup/render-template.dom';
import { strings } from '../toolkit/strings/strings';
import './footer.css';

export interface FooterHooks {
  readonly helpShown: boolean;
  readonly folded: boolean;
  readonly showHelp: (shown: boolean) => void;
  readonly fold: (folded: boolean) => void;
}

export interface Footer {
  readonly element: HTMLElement;
}

const leavingTheFocus = (event: MouseEvent): void => event.preventDefault();

export const renderFooter = (hooks: FooterHooks): Footer => {
  const { actions, foldAway, open, hideHelp, showHelp } = strings.footer;
  const element = rootOf(html`<footer></footer>`, HTMLElement);
  const [arrow, bulb] = [foldIcon(), helpIcon()];
  let { helpShown, folded } = hooks;

  const switchHelp = (): void => {
    helpShown = !helpShown;
    draw();
    hooks.showHelp(helpShown);
  };
  const fold = (): void => {
    folded = !folded;
    if (element.contains(document.activeElement)) element.querySelector('button')?.focus();
    draw();
    hooks.fold(folded);
  };
  const draw = (): void => {
    element.classList.toggle('folded', folded);
    render(
      html`<button
          type="button"
          class="fold"
          aria-label=${actions}
          aria-expanded=${folded ? 'false' : 'true'}
          title=${folded ? open : foldAway}
          @mousedown=${leavingTheFocus}
          @click=${fold}
        >
          ${arrow}
        </button>
        <button
          type="button"
          class="help-switch"
          @mousedown=${leavingTheFocus}
          @click=${switchHelp}
        >
          ${bulb}${helpShown ? hideHelp : showHelp}
        </button>`,
      element,
    );
  };

  draw();
  return { element };
};
