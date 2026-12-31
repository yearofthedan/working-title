import type { Rehomed } from '../../application/restore/restore';
import { strings } from '../toolkit/strings/strings';

export const linesFor = (
  title: string,
  folder: string,
  unopened: readonly string[],
  rehomed: readonly Rehomed[],
): readonly string[] => {
  const { leftOut, rehomed: holds } = strings.openedFromTheFolder;
  return [
    ...(unopened.length === 0 ? [] : [leftOut(title === '' ? folder : title, unopened)]),
    ...rehomed.map((one) =>
      holds(
        one.name,
        one.children,
        one.children === 1 ? one.childLabel : one.childPlural,
        one.lostLabel,
      ),
    ),
  ];
};
