import { type } from 'arktype';

export const inverterButtonMap = {
  Up: 5,
  Down: 4,
  F: 3,
  P: 2,
  Start: 1,
  Stop: 0,
} as const;

export const InverterButton = type.enumerated(
  ...(Object.keys(inverterButtonMap) as (keyof typeof inverterButtonMap)[]),
);

export type InverterButtonType = typeof InverterButton.infer;
