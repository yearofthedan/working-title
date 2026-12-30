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
  settle(): void;
  easing(): () => void;
}

const flat: Keyframe = { height: '0px', marginBlock: '0px', paddingBlock: '0px', opacity: '0' };

const shapeOf = (line: HTMLElement): Keyframe => {
  if (line.hidden) return flat;
  const { height, marginBlock, paddingBlock, opacity } = getComputedStyle(line);
  return { height, marginBlock, paddingBlock, opacity };
};

const timingOf = (line: HTMLElement): KeyframeAnimationOptions => {
  const { transitionDuration, transitionTimingFunction } = getComputedStyle(line);
  return {
    duration: Number.parseFloat(transitionDuration) * 1000,
    easing: transitionTimingFunction,
  };
};

const lineShownIn = (line: HTMLElement): Pick<HelpLine, 'show' | 'settle' | 'easing'> => {
  let shown = !line.hidden;
  let running: Animation | undefined;

  const settle = (): void => {
    running?.cancel();
    running = undefined;
    line.hidden = !shown;
  };

  const easeFrom = (from: Keyframe): void => {
    settle();
    const to = shapeOf(line);
    line.hidden = false;
    const timing = timingOf(line);
    if (from.height === to.height || timing.duration === 0) {
      settle();
      return;
    }
    const animation = line.animate([from, to], timing);
    running = animation;
    animation.finished.then(
      () => {
        if (running === animation) settle();
      },
      () => undefined,
    );
  };

  return {
    show: (next) => {
      if (next === shown) return;
      shown = next;
      settle();
    },
    settle,
    easing: () => {
      const before = { shown, running, shape: shapeOf(line) };
      return () => {
        if (before.shown !== shown || before.running !== running) easeFrom(before.shape);
      };
    },
  };
};

const nothingToShow: Omit<HelpLine, 'element'> = {
  describe: () => undefined,
  show: () => undefined,
  settle: () => undefined,
  easing: () => () => undefined,
};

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
  if (line === null) return { ...nothingToShow, element };

  return {
    ...lineShownIn(line),
    element,
    describe: (field, described) => {
      if (described) field.setAttribute('aria-describedby', line.id);
      else field.removeAttribute('aria-describedby');
    },
  };
};
