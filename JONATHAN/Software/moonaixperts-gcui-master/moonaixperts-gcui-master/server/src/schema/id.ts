import { type } from 'arktype';

export const Id = type('bigint').narrow(
  (id, ctx) => id >= 0n || ctx.mustBe('positive'),
);

export type IdType = typeof Id.infer;
