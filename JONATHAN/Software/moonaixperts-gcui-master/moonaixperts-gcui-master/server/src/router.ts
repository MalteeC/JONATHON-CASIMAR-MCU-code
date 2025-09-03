import { type ExperimentKind } from '$shared/utils';
import { db } from './db';
import type { DbExperiment } from './db/types';
import { dataEventEmitter, inverterPressButtonEventEmitter } from './global';
import type { MessageType } from './schema';
import type { ExperimentType } from './schema/experiment';
import { InverterButton } from './schema/inverterButton';
import { publicProcedure, router } from './trpc';
import { badRequestError, now } from './utils';
import { type } from 'arktype';
import { on } from 'node:events';

function makeExperimentRouter(kind: ExperimentKind) {
  return router({
    start: publicProcedure.mutation(async () => {
      return db.transaction().execute(async (trx) => {
        const { count } = await trx
          .selectFrom(`${kind}_experiment`)
          .select(({ fn }) => fn.countAll<bigint>().as('count'))
          .where('time_ended', 'is', null)
          .executeTakeFirstOrThrow();

        if (count > 0n) {
          throw badRequestError();
        }

        const { insertId } = await trx
          .insertInto(`${kind}_experiment`)
          .values({ time_started: now() })
          .executeTakeFirst();

        return insertId!;
      });
    }),

    end: publicProcedure.mutation(async () => {
      const { numUpdatedRows } = await db
        .updateTable(`${kind}_experiment`)
        .set('time_ended', now())
        .where('time_ended', 'is', null)
        .executeTakeFirst();

      if (numUpdatedRows === 0n) {
        throw badRequestError();
      }
    }),

    getAll: publicProcedure.query(async () => {
      const rows: DbExperiment[] = await db
        .selectFrom(`${kind}_experiment`)
        .selectAll()
        .execute();

      const experiments: ExperimentType[] = rows.map(
        ({ id, name, time_started, time_ended }) => ({
          id,
          name,
          timeStarted: new Date(time_started),
          timeEnded: time_ended === null ? null : new Date(time_ended),
        }),
      );

      return experiments;
    }),
  });
}

const inverterRouter = router({
  pressButton: publicProcedure
    .input(type({ button: InverterButton }))
    .mutation(({ input }) => {
      inverterPressButtonEventEmitter.emit('button', input.button);
    }),
});

export const appRouter = router({
  hammerExperiment: makeExperimentRouter('hammer'),
  vibrationExperiment: makeExperimentRouter('vibration'),
  inverter: inverterRouter,

  controllerData: publicProcedure.subscription(async function* (opts) {
    for await (const [data] of on(dataEventEmitter, 'data', {
      signal: opts.signal,
    })) {
      yield data as MessageType;
    }
  }),
});

export type AppRouter = typeof appRouter;
