import { act } from '@testing-library/react';
import { subscribe, unsubscribe } from 'node:diagnostics_channel';
import type { ChannelListener } from 'node:diagnostics_channel';
import { format } from 'node:util';
import { onTestFinished } from 'vitest';

type ConsoleOutput = { warn: Array<string>; error: Array<string> };

/**
 * Node publishes each console.warn and console.error call on a diagnostics channel.
 * So the console methods stay as they are, and the lines still print.
 */
export function watchConsole(): ConsoleOutput {
  const output: ConsoleOutput = { warn: [], error: [] };

  for (const level of ['warn', 'error'] as const) {
    const channel = `console.${level}`;

    const record: ChannelListener = (message) => {
      if (!Array.isArray(message)) {
        throw new TypeError(`${channel} published no list of arguments.`);
      }

      const args: Array<unknown> = message;
      output[level].push(format(...args));
    };

    subscribe(channel, record);
    onTestFinished(() => {
      unsubscribe(channel, record);
    });
  }

  return output;
}

export function errorMessage(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}

/**
 * XState throws an error that no observer handles from a timer, so one real tick lets that timer run.
 * React runs the effects of a render in `run` when its act() ends, so the tick comes after that act().
 */
// oxlint-disable-next-line quality/no-unknown-returns -- run can return any value, and uncaught() only waits for it.
export async function uncaught(run: () => unknown): Promise<Array<unknown>> {
  const errors: Array<unknown> = [];

  const record = (error: Error) => {
    errors.push(error);
  };

  process.on('uncaughtException', record);

  try {
    await act(async () => {
      await run();
    });
    await act(() => new Promise((resolve) => {
      setTimeout(resolve, 0);
    }));
  } finally {
    process.off('uncaughtException', record);
  }

  return errors;
}
