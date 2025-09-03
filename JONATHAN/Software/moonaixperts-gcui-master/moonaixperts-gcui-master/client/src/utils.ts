import Spline from 'typescript-cubic-spline';

export function resampleEvenly(
  points: (readonly [number, number])[],
  numPoints: number,
): [number, number][] {
  if (points.length < 2) throw new Error('Need at least two points');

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
