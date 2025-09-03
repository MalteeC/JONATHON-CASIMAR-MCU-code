import { initTRPC } from '@trpc/server';
import SuperJSON from 'superjson';

export const t = initTRPC.create({ transformer: SuperJSON });

export const { router } = t;

export const publicProcedure = t.procedure.use(async (opts) => {
  const result = await opts.next();
  if (!result.ok) console.error(result.error);
  return result;
});
