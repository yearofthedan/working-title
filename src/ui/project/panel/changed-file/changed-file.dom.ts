import type { ChangedPiece } from '../../../../application/project/project';
import { html } from '../../../markup/lit';
import { rootOf } from '../../../markup/render-template.dom';
import { strings } from '../../../strings/strings';
import './changed-file.css';

export type ChangedFileChoice = 'mine' | 'file';

export interface ChangedFileHooks {
  readonly choose: (choice: ChangedFileChoice) => Promise<string | undefined>;
  readonly afterChoosing: () => void;
}

export interface ChangedFile {
  readonly element: HTMLElement;
  show(change: ChangedPiece): void;
  alreadyShows(change: ChangedPiece): boolean;
}

interface Block {
  readonly element: HTMLDivElement;
  readonly heading: HTMLElement;
  readonly text: HTMLElement;
  readonly actions: HTMLElement;
  readonly message: HTMLElement;
}

const aChangedFileBlock = (): Block => {
  const element = rootOf(
    html`<div class="changed-file">
      <h3 id="changed-file">${strings.changedFile.inYourFolder}</h3>
      <div class="changed-file-text" role="group" aria-labelledby="changed-file" tabindex="0"></div>
      <div class="changed-file-actions"></div>
      <p role="status"></p>
    </div>`,
    HTMLDivElement,
  );
  return {
    element,
    heading: element.querySelector('h3')!,
    text: element.querySelector('.changed-file-text')!,
    actions: element.querySelector('.changed-file-actions')!,
    message: element.querySelector('p')!,
  };
};

const saying = (message: HTMLElement, said: string, urgent: boolean): void => {
  message.setAttribute('role', urgent ? 'alert' : 'status');
  message.textContent = said;
};

const aButton = (
  label: string,
  which: ChangedFileChoice,
  chosen: (which: ChangedFileChoice) => Promise<void>,
): HTMLButtonElement => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('mousedown', (event) => event.preventDefault());
  button.addEventListener('click', () => void chosen(which));
  return button;
};

const showingTheChange = (
  block: Block,
  change: ChangedPiece,
  chosen: (which: ChangedFileChoice) => Promise<void>,
): void => {
  block.element.replaceChildren(block.heading, block.text, block.actions, block.message);
  block.text.textContent = change.text;
  block.actions.replaceChildren(
    aButton(strings.changedFile.keepMine, 'mine', chosen),
    ...(change.usable ? [aButton(strings.changedFile.useTheFiles, 'file', chosen)] : []),
  );
  saying(block.message, change.usable ? '' : strings.changedFile.cannotUse, false);
};

export const renderChangedFile = (hooks: ChangedFileHooks): ChangedFile => {
  const block = aChangedFileBlock();
  let showing: ChangedPiece | undefined;

  const chosen = async (which: ChangedFileChoice): Promise<void> => {
    let saved: string | undefined;
    try {
      saved = await hooks.choose(which);
    } catch {
      saying(block.message, strings.changedFile.failed[which], true);
      return;
    }
    if (saved === undefined) {
      block.actions.querySelector('button')?.focus();
      return;
    }
    showing = undefined;
    block.heading.remove();
    block.text.remove();
    block.actions.remove();
    saying(block.message, strings.changedFile.savedAs(saved), false);
    hooks.afterChoosing();
  };

  return {
    element: block.element,

    show: (change) => {
      showingTheChange(block, change, chosen);
      showing = change;
    },

    alreadyShows: (change) =>
      showing !== undefined &&
      showing.id === change.id &&
      showing.text === change.text &&
      showing.usable === change.usable,
  };
};
