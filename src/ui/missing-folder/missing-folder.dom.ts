import { html } from '../toolkit/markup/lit';
import { rootOf } from '../toolkit/markup/render-template.dom';
import { strings } from '../toolkit/strings/strings';

export interface MissingFolder {
  readonly projectsFolder: string;
  readonly folder: string;
  readonly retry: () => void;
}

export const renderMissingFolder = ({
  projectsFolder,
  folder,
  retry,
}: MissingFolder): HTMLElement => {
  const { notice, retry: again } = strings.missingFolder;
  const element = rootOf(
    html`<p class="missing-folder">
      ${notice(projectsFolder, folder)} <button type="button">${again}</button>
    </p>`,
    HTMLParagraphElement,
  );
  element.querySelector('button')!.addEventListener('click', () => retry());
  return element;
};
