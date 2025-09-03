import {
  INVERTER_DISPLAY_HEIGHT,
  INVERTER_DISPLAY_WIDTH,
} from '$shared/constants';
import type {
  AccelerationInDataType,
  InverterInDataType,
} from '$shared/schema';
import type { ControllerKind } from '$shared/utils';
import { WebSocketServer } from 'ws';

const FREQUENCY = 10;
const BROADCAST_INTERVAL = 5;
const RESTART_INTERVAL = 3000;

function generateAcceleration(coefficient: number = 1) {
  return Math.sin(
    (2 * Math.PI * coefficient * FREQUENCY * performance.now()) / 1000 +
      0.5 * (Math.random() - 0.5),
  );
}

export function generateAccelerationData(
  timestamp: number,
): AccelerationInDataType {
  return {
    timestamp,
    hammerExperiment: [generateAcceleration(), 0, 0],
    vibrationExperiment: {
      top: [generateAcceleration(), 0, 0],
      bottom: [generateAcceleration(2), 0, 0],
    },
  };
}

export function generateInverterData(timestamp: number): InverterInDataType {
  const displayDataBuffer = Buffer.from(
    new Uint8Array(INVERTER_DISPLAY_WIDTH * INVERTER_DISPLAY_HEIGHT).map(() =>
      Math.floor(Math.random() * 256),
    ),
  );

  return {
    timestamp,
    displayData: displayDataBuffer.toString('base64'),
  };
}

export function runMockController<T>(
  kind: ControllerKind,
  port: number,
  generateData: (timestamp: number) => T,
) {
  const logPrefix = `[mock ${kind} controller]`;

  let wss: WebSocketServer;

  function start() {
    console.log(logPrefix, 'Starting server...');

    wss = new WebSocketServer({ port });

    let interval: NodeJS.Timeout;

    wss.on('listening', () => {
      console.log(logPrefix, 'Server started');
      interval = setInterval(() => {
        const timestamp = Date.now();
        const data = JSON.stringify({ timestamp, ...generateData(timestamp) });
        wss.clients.forEach((ws) => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(data);
          }
        });
      }, BROADCAST_INTERVAL);
    });

    wss.on('connection', (ws, req) => {
      const connectionLogPrefix = `${logPrefix} [${req.socket.remoteAddress}]`;

      console.log(connectionLogPrefix, 'Client connected');

      ws.on('close', (code, reason) => {
        const reasonSuffix = reason.length ? `: ${reason}` : '';
        console.log(
          connectionLogPrefix,
          `Client connection closed (${code})${reasonSuffix}`,
        );
      });

      ws.on('error', (error) => {
        console.error(connectionLogPrefix, error);
        ws.close();
      });
    });

    wss.on('close', () => {
      console.log(logPrefix, 'Server stopped');
      clearInterval(interval);
      restart();
    });

    wss.on('error', (error) => {
      console.error(logPrefix, error);
      wss.close();
    });
  }

  function restart() {
    console.log(
      logPrefix,
      `Restarting server in ${RESTART_INTERVAL / 1000} seconds...`,
    );
    setTimeout(start, RESTART_INTERVAL);
  }

  start();
}
