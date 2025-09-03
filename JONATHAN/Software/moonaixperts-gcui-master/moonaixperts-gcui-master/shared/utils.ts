import Spline from 'typescript-cubic-spline';

export const experimentKinds = ['hammer', 'vibration'] as const;
export type ExperimentKind = (typeof experimentKinds)[number];

export const controllerKinds = ['acceleration', 'inverter'] as const;
export type ControllerKind = (typeof controllerKinds)[number];

// eslint-disable-next-line @typescript-eslint/no-wrapper-object-types
export type Comparable = Object;

export function lowerBound<T extends Comparable>(
  arr: readonly T[],
  target: T,
): number;
export function lowerBound<T, C extends Comparable>(
  arr: readonly T[],
  target: C,
  mapToComparable: (a: T) => C,
): number;
export function lowerBound<T, C extends Comparable>(
  arr: readonly T[],
  target: C,
  mapToComparable?: (a: T) => C,
): number {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  mapToComparable ??= (a) => a as any;

  let left = 0;
  let right = arr.length;

  while (left < right) {
    const mid = Math.floor((left + right) / 2);
    if (mapToComparable(arr[mid]!) < target) {
      left = mid + 1;
    } else {
      right = mid;
    }
  }

  return left;
}

export function resampleEvenly(
  points: readonly (readonly [number, number])[],
  numPoints: number,
): [number, number][] {
  if (points.length < 2) throw new Error('At least 2 points must be provided');

  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);

  const spline = new Spline(xs, ys);

  const tStart = xs[0]!;
  const tEnd = xs.at(-1)!;
  const dt = (tEnd - tStart) / (numPoints - 1);

  const resampled: [number, number][] = [];
  for (let i = 0; i < numPoints; i++) {
    const t = tStart + i * dt;
    const y = spline.at(t);
    resampled.push([t, y]);
  }

  return resampled;
}
