export const whileMeasuring = (transitioned: string, keepsVisibility: boolean): string =>
  transitioned
    .split(', ')
    .filter(
      (property) =>
        property !== 'width' &&
        property !== 'height' &&
        (keepsVisibility || property !== 'visibility'),
    )
    .join(', ');

export const timingOf = ({
  transitionDuration,
  transitionTimingFunction,
}: {
  readonly transitionDuration: string;
  readonly transitionTimingFunction: string;
}): { readonly duration: number; readonly easing: string } => ({
  duration: Number.parseFloat(transitionDuration) * 1000,
  easing: transitionTimingFunction,
});
