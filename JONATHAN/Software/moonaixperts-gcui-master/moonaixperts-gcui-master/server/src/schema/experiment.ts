import { Id } from './id';
import { type } from 'arktype';

export const Experiment = type({
  id: Id,
  name: 'string | null',
  timeStarted: 'Date',
  timeEnded: 'Date | null',
});

export type ExperimentType = typeof Experiment.infer;
