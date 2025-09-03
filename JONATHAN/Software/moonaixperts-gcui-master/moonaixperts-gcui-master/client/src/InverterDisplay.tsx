import {
  INVERTER_DISPLAY_HEIGHT,
  INVERTER_DISPLAY_WIDTH,
} from '$shared/constants';
import type { InverterButtonType } from '../../server/src/schema/inverterButton';
import { trpc } from './trpc';
import { Button, Center, SimpleGrid, Stack } from '@mantine/core';
import { useMutation } from '@tanstack/react-query';
import { useSubscription } from '@trpc/tanstack-react-query';
import { useEffect, useRef, useState } from 'react';

const PIXEL_SIZE = 4;

export function InverterDisplay() {
  const [inverterDisplayData, setInverterDisplayData] = useState<string>();

  useSubscription(
    trpc.controllerData.subscriptionOptions(undefined, {
      onData(message) {
        if (message.kind === 'inverter') {
          setInverterDisplayData(message.data.displayData);
        }
      },
    }),
  );

  const inverterDisplayCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const bitmap = inverterDisplayData && atob(inverterDisplayData);

      const canvas = inverterDisplayCanvasRef.current!;
      const ctx = canvas.getContext('2d')!;

      for (let y = 0; y < INVERTER_DISPLAY_HEIGHT; y++) {
        for (let x = 0; x < INVERTER_DISPLAY_WIDTH; x++) {
          const pos = y * INVERTER_DISPLAY_WIDTH + x;
          const charPos = Math.floor(pos / 8);
          const bitPos = 7 - (pos % 8);
          const bit = Boolean(
            bitmap && bitmap.charCodeAt(charPos) & (1 << bitPos),
          );
          ctx.fillStyle = bit ? '#333333' : '#aacc00';
          ctx.fillRect(x * PIXEL_SIZE, y * PIXEL_SIZE, PIXEL_SIZE, PIXEL_SIZE);
        }
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [inverterDisplayData]);

  const { mutate: pressButton } = useMutation(
    trpc.inverter.pressButton.mutationOptions(),
  );

  const makeInverterButton = (
    button: InverterButtonType,
    variant: 'default' | 'green' | 'red' = 'default',
  ) => (
    <Button
      {...(variant === 'default' ? { variant } : { color: variant })}
      onClick={() => pressButton({ button })}
    >
      {button}
    </Button>
  );

  return (
    <Stack>
      <canvas
        ref={inverterDisplayCanvasRef}
        width={INVERTER_DISPLAY_WIDTH * PIXEL_SIZE}
        height={INVERTER_DISPLAY_HEIGHT * PIXEL_SIZE}
        style={{ imageRendering: 'pixelated' }}
      />
      <Center display="none">
        {/* WIP */}
        <SimpleGrid cols={3} spacing="xs">
          {makeInverterButton('Up')}
          {makeInverterButton('F')}
          {makeInverterButton('Start', 'green')}

          {makeInverterButton('Down')}
          {makeInverterButton('P')}
          {makeInverterButton('Stop', 'red')}
        </SimpleGrid>
      </Center>
    </Stack>
  );
}
