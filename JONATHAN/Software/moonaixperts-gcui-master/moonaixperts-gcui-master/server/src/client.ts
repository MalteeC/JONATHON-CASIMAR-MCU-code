import {
  type AccelerationInDataType,
  type InverterInDataType,
} from '$shared/schema';
import { type ControllerKind, type ExperimentKind } from '$shared/utils';
import { db } from './db';
import type { Database } from './db/types';
import { dataEventEmitter } from './global';
import { now } from './utils';
import { type Type, type } from 'arktype';
import type { InsertResult, Transaction } from 'kysely';
import WebSocket from 'ws';

async function checkForActiveExperiment(
  kind: ExperimentKind,
  trx: Transaction<Database>,
) {
  const { count } = await trx
    .selectFrom(`${kind}_experiment`)
    .select(({ fn }) => fn.countAll<bigint>().as('count'))
    .where('time_ended', 'is', null)
    .executeTakeFirstOrThrow();
  return count > 0n;
}

export function consumeAccelerationData(data: AccelerationInDataType) {
  return db.transaction().execute(async (trx) => {
    const [hammerExperimentRunning, vibrationExperimentRunning] =
      await Promise.all([
        checkForActiveExperiment('hammer', trx),
        checkForActiveExperiment('vibration', trx),
      ]);

    if (!hammerExperimentRunning && !vibrationExperimentRunning) return;

    dataEventEmitter.emit('data', { kind: 'acceleration', data });

    const { timestamp } = data;

    const commonFields = {
      timestamp,
      time_created: now(),
    };

    const insertPromises: Promise<InsertResult>[] = [];

    if (hammerExperimentRunning) {
      const [x, y, z] = data.hammerExperiment;

      insertPromises.push(
        trx
          .insertInto('hammer_experiment_data')
          .values({ ...commonFields, x, y, z })
          .executeTakeFirst(),
      );
    }

    if (vibrationExperimentRunning) {
      const {
        top: [top_x, top_y, top_z],
        bottom: [bottom_x, bottom_y, bottom_z],
      } = data.vibrationExperiment;

      insertPromises.push(
        trx
          .insertInto('vibration_experiment_data')
          .values({
            ...commonFields,
            top_x,
            top_y,
            top_z,
            bottom_x,
            bottom_y,
            bottom_z,
          })
          .executeTakeFirst(),
      );
    }

    await Promise.all(insertPromises);
  });
}

export function consumeInverterData(data: InverterInDataType) {
  return db.transaction().execute(async (trx) => {
    const [hammerExperimentRunning, vibrationExperimentRunning] =
      await Promise.all([
        checkForActiveExperiment('hammer', trx),
        checkForActiveExperiment('vibration', trx),
      ]);

    if (!hammerExperimentRunning && !vibrationExperimentRunning) return;

    dataEventEmitter.emit('data', { kind: 'inverter', data });

    const { timestamp, displayData } = data;

    await trx
      .insertInto('inverter_data')
      .values({ timestamp, time_created: now(), display_data: displayData })
      .execute();
  });
}

const RECONNECT_INTERVAL = 3000;

type DataTypeFromControllerKind<Kind extends ControllerKind> =
  Kind extends 'acceleration'
    ? AccelerationInDataType
    : Kind extends 'inverter'
      ? InverterInDataType
      : never;

export function runClient<Kind extends ControllerKind>(
  kind: Kind,
  url: string,
  dataType: Type<DataTypeFromControllerKind<Kind>>,
  consumeData: (data: DataTypeFromControllerKind<Kind>) => void,
) {
  const logPrefix = `[${kind} client]`;

  let ws: WebSocket;

  function connect() {
    console.log(logPrefix, 'Connecting...');

    ws = new WebSocket(url);

    ws.on('open', () => {
      console.log(logPrefix, 'Successfully connected');
    });

    ws.on('message', (data) => {
      try {
        if (!(data instanceof Buffer)) {
          throw new Error('Incoming data is not of type Buffer');
        }
        const parsedData = type('string.json.parse')
          .to(dataType as Type)
          .assert(data.toString()) as DataTypeFromControllerKind<Kind>;
        consumeData(parsedData);
      } catch (error) {
        console.error(logPrefix, error);
      }
    });

    ws.on('close', (code, reason) => {
      const reasonSuffix = reason.length ? `: ${reason}` : '';
      console.log(logPrefix, `Connection closed (${code})${reasonSuffix}`);
      retryConnection();
    });

    ws.on('error', (error) => {
      console.error(logPrefix, error);
      ws.close();
    });
  }

  function retryConnection() {
    console.log(
      logPrefix,
      `Retrying connection in ${RECONNECT_INTERVAL / 1000} seconds...`,
    );
    setTimeout(connect, RECONNECT_INTERVAL);
  }

  connect();
}
