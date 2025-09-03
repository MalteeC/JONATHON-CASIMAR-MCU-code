import { TRPCError } from '@trpc/server';

export const badRequestError = () => new TRPCError({ code: 'BAD_REQUEST' });
export const notFoundError = () => new TRPCError({ code: 'NOT_FOUND' });
export const internalServerError = () =>
  new TRPCError({ code: 'INTERNAL_SERVER_ERROR' });
