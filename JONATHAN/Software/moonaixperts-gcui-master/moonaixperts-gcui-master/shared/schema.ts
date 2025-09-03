import { type } from 'arktype';

export const AccelerationInData = type({
  timestamp: 'number',
  hammerExperiment: ['number', 'number', 'number'],
  vibrationExperiment: {
    top: ['number', 'number', 'number'],
    bottom: ['number', 'number', 'number'],
  },
});

export const InverterInData = type({
  timestamp: 'number',
  displayData: 'string.base64',
});

export const InverterOutData = type({
  button: 'number', // top-down, then left to right
});

export type AccelerationInDataType = typeof AccelerationInData.infer;
export type InverterInDataType = typeof InverterInData.infer;
export type InverterOutDataType = typeof InverterOutData.infer;
