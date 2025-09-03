import type { ExperimentType } from '$server';
import type { ExperimentKind } from '$shared/utils';
import { useExperimentQueries } from './hooks';
import { Loader, Stack, Table, Title } from '@mantine/core';

export function PastExperiments() {
  const experimentQueries = useExperimentQueries();

  const [isLoading, isError] = [
    Object.values(experimentQueries).some(({ isFetching }) => isFetching),
    Object.values(experimentQueries).some(({ isError }) => isError),
  ];

  return (
    <>
      {isLoading ? (
        <Loader />
      ) : isError ? (
        <Title ta="center" c="red">
          Error
        </Title>
      ) : (
        <Stack>
          <ExperimentList
            kind="Hammer"
            experiments={experimentQueries.hammer.data!}
          />
          <ExperimentList
            kind="Vibration"
            experiments={experimentQueries.vibration.data!}
          />
        </Stack>
      )}
    </>
  );
}

function ExperimentList({
  kind,
  experiments,
}: {
  kind: Capitalize<ExperimentKind>;
  experiments: ExperimentType[];
}) {
  return (
    <Stack>
      <Title order={3}>{kind} experiments</Title>
      <Table>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Time started</Table.Th>
            <Table.Th>Time ended</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {experiments.map((experiment) => (
            <Table.Tr key={experiment.id}>
              <Table.Td>
                {experiment.timeStarted.toLocaleString('de-DE')}
              </Table.Td>
              <Table.Td>
                {experiment.timeEnded?.toLocaleString('de-DE')}
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Stack>
  );
}
