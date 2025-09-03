import type { ExperimentKind } from '$shared/utils';
import { trpc } from './trpc';
import { type UseQueryResult, useQuery } from '@tanstack/react-query';

export function useExperimentQueries() {
  return {
    hammer: useQuery(trpc.hammerExperiment.getAll.queryOptions()),
    vibration: useQuery(trpc.vibrationExperiment.getAll.queryOptions()),
  } satisfies { [Kind in ExperimentKind]: UseQueryResult<unknown, unknown> };
}
