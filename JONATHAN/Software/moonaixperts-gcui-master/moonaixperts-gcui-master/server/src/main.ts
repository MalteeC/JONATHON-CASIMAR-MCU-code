import { AccelerationInData, InverterInData } from '$shared/schema';
import {
  consumeAccelerationData,
  consumeInverterData,
  runClient,
} from './client';
import {
  ACCELERATION_CONTROLLER_URL,
  INVERTER_CONTROLLER_URL,
  MOCK_ACCELERATION_CONTROLLER_PORT,
  MOCK_INVERTER_CONTROLLER_PORT,
  RUN_MOCK_CONTROLLERS,
} from './global';
import { runHttpServer } from './httpServer';
import {
  generateAccelerationData,
  generateInverterData,
  runMockController,
} from './mockControllers';
import { runWsServer } from './wsServer';

runHttpServer();
runWsServer();

if (RUN_MOCK_CONTROLLERS) {
  runMockController(
    'acceleration',
    MOCK_ACCELERATION_CONTROLLER_PORT!,
    generateAccelerationData,
  );
  runMockController(
    'inverter',
    MOCK_INVERTER_CONTROLLER_PORT!,
    generateInverterData,
  );
}

if (ACCELERATION_CONTROLLER_URL) {
  runClient(
    'acceleration',
    ACCELERATION_CONTROLLER_URL,
    AccelerationInData,
    consumeAccelerationData,
  );
}

if (INVERTER_CONTROLLER_URL) {
  runClient(
    'inverter',
    INVERTER_CONTROLLER_URL,
    InverterInData,
    consumeInverterData,
  );
}
