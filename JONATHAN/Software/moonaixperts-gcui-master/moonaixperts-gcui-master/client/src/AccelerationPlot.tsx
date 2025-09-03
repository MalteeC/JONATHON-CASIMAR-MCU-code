import type { AccelerationInDataType } from '$shared/schema';
import { type ExperimentKind, lowerBound, resampleEvenly } from '$shared/utils';
import { trpc } from './trpc';
import { useForceUpdate, useStateWithDeps } from '@aweebit/react-essentials';
import {
  Center,
  Divider,
  Fieldset,
  Group,
  NumberInput,
  SegmentedControl,
  type SegmentedControlItem,
  Stack,
} from '@mantine/core';
import { useSubscription } from '@trpc/tanstack-react-query';
import { type Complex, fft } from 'mathjs';
import { useMemo, useRef, useState } from 'react';
import Plot from 'react-plotly.js';

const hammerExperimentSensorOptions = [
  { value: 'hammer', label: 'Hammer experiment' },
] as const satisfies SegmentedControlItem[];

const vibrationExperimentSensorOptions = [
  {
    value: 'vibration-top',
    label: 'Vibration experiment (top)',
  },
  {
    value: 'vibration-bottom',
    label: 'Vibration experiment (bottom)',
  },
] as const satisfies SegmentedControlItem[];

type SensorOption = (
  | typeof hammerExperimentSensorOptions
  | typeof vibrationExperimentSensorOptions
)[number]['value'];

const domainOptions = [
  { value: 'frequency', label: 'Frequency domain' },
  { value: 'time', label: 'Time domain' },
] as const satisfies SegmentedControlItem[];

type DomainOption = (typeof domainOptions)[number]['value'];

const mainTargetOptions = [
  { value: 'x', label: 'X' },
  { value: 'y', label: 'Y' },
  { value: 'z', label: 'Z' },
] as const satisfies SegmentedControlItem[];

const additionalTargetOptions = [
  [
    { value: 'angle-x', label: 'Angle with X direction' },
    { value: 'angle-y', label: 'Angle with Y direction' },
    { value: 'angle-z', label: 'Angle with Z direction' },
  ],
  [{ value: 'magnitude', label: 'Magnitude' }],
] as const satisfies SegmentedControlItem[][];

type TargetOption = (
  | typeof mainTargetOptions
  | (typeof additionalTargetOptions)[number]
)[number]['value'];

export type AccelerationPlotProps = {
  experimentRunning: { [Kind in ExperimentKind]: boolean | undefined };
};

export function AccelerationPlot({ experimentRunning }: AccelerationPlotProps) {
  const [forceUpdate] = useForceUpdate();

  const accelerationDataRef = useRef<AccelerationInDataType[]>([]);
  const latestTimestampRef = useRef(Number.NEGATIVE_INFINITY);

  useSubscription(
    trpc.controllerData.subscriptionOptions(undefined, {
      onData(message) {
        if (message.kind === 'acceleration') {
          accelerationDataRef.current.splice(
            lowerBound(
              accelerationDataRef.current,
              message.data.timestamp,
              ({ timestamp }) => timestamp,
            ),
            0,
            message.data,
          );
          latestTimestampRef.current = Math.max(
            latestTimestampRef.current,
            message.data.timestamp,
          );
          forceUpdate();
        }
      },
    }),
  );

  const [timeWindow, setTimeWindow] = useState(1000);
  const [samplingFrequency, setSamplingFrequency] = useState(250);

  const selectedAccelerationData = useMemo(() => {
    return accelerationDataRef.current.filter(({ timestamp }) => {
      return timestamp >= latestTimestampRef.current - timeWindow;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accelerationDataRef.current, latestTimestampRef.current, timeWindow]);

  const [plotSensor, setPlotSensor] = useStateWithDeps<SensorOption>(() => {
    return experimentRunning.hammer ? 'hammer' : 'vibration-top';
  }, [experimentRunning.hammer]);
  const [plotDomain, setPlotDomain] = useState<DomainOption>('frequency');
  const [plotTarget, setPlotTarget] = useStateWithDeps<TargetOption>(
    (prev) =>
      plotDomain === 'frequency' &&
      mainTargetOptions.every(({ value }) => value !== prev)
        ? 'x'
        : (prev ?? 'x'),
    [plotDomain],
  );

  const points = useMemo(() => {
    const getSensorData = (data: AccelerationInDataType) =>
      plotSensor === 'hammer'
        ? data.hammerExperiment
        : data.vibrationExperiment[
            plotSensor === 'vibration-top' ? 'top' : 'bottom'
          ];

    const getValue: ([x, y, z]: [number, number, number]) => number = (() => {
      switch (plotTarget) {
        case 'x':
        case 'y':
        case 'z':
          return ([x, y, z]) => ({ x, y, z })[plotTarget];
        case 'magnitude':
          return ([x, y, z]) => Math.hypot(x, y, z);
        case 'angle-x':
        case 'angle-y':
        case 'angle-z':
          return ([x, y, z]) =>
            Math.acos(
              { x, y, z }[plotTarget.at(-1) as 'x' | 'y' | 'z'] /
                Math.hypot(x, y, z),
            );
      }
    })();

    return selectedAccelerationData.map(
      (data) => [data.timestamp, getValue(getSensorData(data))] as const,
    );
  }, [plotSensor, plotTarget, selectedAccelerationData]);

  const frequencyBins = useMemo(() => {
    if (plotDomain !== 'frequency' || points.length < 2) return [];
    const duration = (points.at(-1)![0] - points[0]![0]) / 1000;
    const numSamplePoints = Math.ceil(duration * samplingFrequency) + 1;
    if (numSamplePoints < 2) return [];
    const resampled = resampleEvenly(points, numSamplePoints);
    const fftResult = fft(resampled.map(([, y]) => y)) as unknown as Complex[];
    return fftResult
      .slice(0, Math.floor(fftResult.length / 2))
      .map(
        (complex, index) =>
          [index / duration, Math.hypot(complex.re, complex.im)] as const,
      );
  }, [samplingFrequency, plotDomain, points]);

  const [xs, ys] = useMemo(() => {
    switch (plotDomain) {
      case 'frequency':
        return [
          frequencyBins.map(([x]) => x),
          frequencyBins.map(([, y]) => y),
        ] as const;
      case 'time':
        return [
          points.map(([x]) => new Date(x)),
          points.map(([, y]) => y),
        ] as const;
    }
  }, [plotDomain, points, frequencyBins]);

  return (
    <Stack>
      <Center>
        <Group align="baseline">
          <NumberInput
            label="Time window"
            value={timeWindow}
            suffix=" ms"
            min={100}
            step={100}
            required
            withAsterisk={false}
            onChange={(value) => {
              if (typeof value === 'number') {
                setTimeWindow(value);
              }
            }}
          />
          <NumberInput
            label="Sampling frequency"
            value={samplingFrequency}
            suffix=" Hz"
            min={10}
            step={10}
            required
            withAsterisk={false}
            onChange={(value) => {
              if (typeof value === 'number') {
                setSamplingFrequency(value);
              }
            }}
          />
        </Group>
      </Center>
      <Fieldset legend="Plot selection">
        <Stack gap="xs">
          <SegmentedControl
            data={[
              ...(experimentRunning.hammer
                ? hammerExperimentSensorOptions
                : []),
              ...(experimentRunning.vibration
                ? vibrationExperimentSensorOptions
                : []),
            ]}
            value={plotSensor}
            onChange={setPlotSensor as (value: string) => void}
          />
          <Divider />
          <SegmentedControl
            data={domainOptions}
            value={plotDomain}
            onChange={setPlotDomain as (value: string) => void}
          />
          <Divider />
          <SegmentedControl
            data={mainTargetOptions}
            value={plotTarget}
            onChange={setPlotTarget as (value: string) => void}
          />
          {plotDomain === 'time' &&
            additionalTargetOptions.map((data) => (
              <SegmentedControl
                data={data}
                value={plotTarget}
                onChange={setPlotTarget as (value: string) => void}
              />
            ))}
        </Stack>
      </Fieldset>
      <Center>
        <Plot
          data={[
            {
              x: xs,
              y: ys,
              type: 'scatter',
              mode: plotDomain === 'frequency' ? 'lines' : 'lines+markers',
              line: { shape: 'spline' },
            },
          ]}
          layout={{
            xaxis: { fixedrange: true },
            yaxis: {
              fixedrange: true,
              ...(plotTarget.startsWith('angle-')
                ? {
                    tickmode: 'array',
                    tickvals: [
                      0,
                      Math.PI / 4,
                      Math.PI / 2,
                      (3 * Math.PI) / 4,
                      Math.PI,
                    ],
                    ticktext: ['0', 'π/4', 'π/2', '3π/4', 'π'],
                  }
                : null),
            },
          }}
          config={{ displayModeBar: false }}
        />
      </Center>
    </Stack>
  );
}
