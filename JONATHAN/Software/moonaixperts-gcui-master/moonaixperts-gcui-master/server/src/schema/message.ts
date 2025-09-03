import { AccelerationInData, InverterInData } from '$shared/schema';
import { type } from 'arktype';

export const AccelerationMessage = type({
  kind: '"acceleration"',
  data: AccelerationInData,
});

export const InverterMessage = type({
  kind: '"inverter"',
  data: InverterInData,
});

export const Message = AccelerationMessage.or(InverterMessage);

export type AccelerationMessageType = typeof AccelerationMessage.infer;
export type InverterMessageType = typeof InverterMessage.infer;
export type MessageType = typeof Message.infer;
