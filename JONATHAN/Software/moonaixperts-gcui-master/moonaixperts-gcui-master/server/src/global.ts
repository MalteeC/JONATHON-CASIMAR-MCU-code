import type { MessageType } from './schema';
import type { InverterButtonType } from './schema/inverterButton';
import { getAppDataPath } from './utils';
import { resolve } from 'node:path';
import { EventEmitter } from 'node:stream';

export const HTTP_PORT = import.meta.env.PUBLIC_HTTP_PORT;
export const WS_PORT = import.meta.env.PUBLIC_WS_PORT;

export const APP_NAME = import.meta.env.PUBLIC_APP_NAME;
export const APP_DATA_PATH = resolve(
  import.meta.dirname,
  '../..',
  import.meta.env.PUBLIC_APP_DATA_PATH || getAppDataPath(APP_NAME),
);

export const ACCELERATION_CONTROLLER_URL = import.meta.env
  .PUBLIC_ACCELERATION_CONTROLLER_URL;
export const INVERTER_CONTROLLER_URL = import.meta.env
  .PUBLIC_INVERTER_CONTROLLER_URL;

export const RUN_MOCK_CONTROLLERS = import.meta.env.PUBLIC_RUN_MOCK_CONTROLLERS;
export const MOCK_ACCELERATION_CONTROLLER_PORT = import.meta.env
  .PUBLIC_MOCK_ACCELERATION_CONTROLLER_PORT;
export const MOCK_INVERTER_CONTROLLER_PORT = import.meta.env
  .PUBLIC_MOCK_INVERTER_CONTROLLER_PORT;

export const dataEventEmitter = new EventEmitter<{
  data: [MessageType];
}>();

export const inverterPressButtonEventEmitter = new EventEmitter<{
  button: [InverterButtonType];
}>();
