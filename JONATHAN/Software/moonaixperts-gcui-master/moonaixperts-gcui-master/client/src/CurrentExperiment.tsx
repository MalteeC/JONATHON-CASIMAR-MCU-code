import type { ExperimentType } from '$server';
import type { ExperimentKind } from '$shared/utils';
import { AccelerationPlot } from './AccelerationPlot';
import { InverterDisplay } from './InverterDisplay';
import { useExperimentQueries } from './hooks';
import { queryClient, trpc } from './trpc';
import { Button, Center, Group, Loader } from '@mantine/core';
import {
  type AnyUseMutationOptions,
  type UseMutationResult,
  useMutation,
} from '@tanstack/react-query';
import { type TRPCQueryKey } from '@trpc/tanstack-react-query';
import { useMemo } from 'react';

function mutationOptionsFactory<TVariables, TData>(
  queryKeysToInvalidate: TRPCQueryKey[],
): AnyUseMutationOptions {
  return {
    onSuccess: () => {
      queryKeysToInvalidate.forEach((queryKey) => {
        queryClient.invalidateQueries({ queryKey });
      });
    },
  };
}

const hammerExperimentMutationOptions = mutationOptionsFactory([
  trpc.hammerExperiment.getAll.queryKey(),
]);

const vibrationExperimentMutationOptions = mutationOptionsFactory([
  trpc.vibrationExperiment.getAll.queryKey(),
]);

const hasActiveExperiment = (experiments: ExperimentType[] | undefined) =>
  experiments?.some((experiment) => experiment.timeEnded === null);

export function CurrentExperiment() {
  const experimentQueries = useExperimentQueries();

  const experimentRunning: { [Kind in ExperimentKind]: boolean | undefined } = {
    hammer: useMemo(
      () => hasActiveExperiment(experimentQueries.hammer.data),
      [experimentQueries.hammer.data],
    ),
    vibration: useMemo(
      () => hasActiveExperiment(experimentQueries.vibration.data),
      [experimentQueries.vibration.data],
    ),
  };

  const experimentsRunning = Object.values(experimentRunning).includes(true);

  const experimentMutations = {
    hammer: {
      start: useMutation(
        trpc.hammerExperiment.start.mutationOptions(
          hammerExperimentMutationOptions,
        ),
      ),
      end: useMutation(
        trpc.hammerExperiment.end.mutationOptions(
          hammerExperimentMutationOptions,
        ),
      ),
    },
    vibration: {
      start: useMutation(
        trpc.vibrationExperiment.start.mutationOptions(
          vibrationExperimentMutationOptions,
        ),
      ),
      end: useMutation(
        trpc.vibrationExperiment.end.mutationOptions(
          vibrationExperimentMutationOptions,
        ),
      ),
    },
  } satisfies {
    [Kind in ExperimentKind]: {
      start: UseMutationResult<unknown, unknown, void>;
      end: UseMutationResult<unknown, unknown, void>;
    };
  };

  const isLoading =
    Object.values(experimentQueries).some(({ isFetching }) => isFetching) ||
    Object.values(experimentMutations).some((mutations) =>
      Object.values(mutations).some(({ isPending }) => isPending),
    );

  const makeExperimentButton = (kind: ExperimentKind) =>
    experimentRunning[kind] ? (
      <Button
        onClick={() => experimentMutations[kind].end.mutate()}
        color="red"
      >
        End {kind} experiment
      </Button>
    ) : (
      !experimentsRunning && (
        <Button onClick={() => experimentMutations[kind].start.mutate()}>
          Start {kind} experiment
        </Button>
      )
    );

  return (
    <>
      <Center>
        {isLoading ? (
          <Loader />
        ) : (
          <Group>
            {makeExperimentButton('hammer')}
            {makeExperimentButton('vibration')}
          </Group>
        )}
      </Center>
      {experimentsRunning && (
        <>
          <Center>
            <AccelerationPlot experimentRunning={experimentRunning} />
          </Center>
          <Center>
            <InverterDisplay />
          </Center>
        </>
      )}
    </>
  );
}
