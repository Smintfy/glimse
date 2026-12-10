// The xstate-production project in vitest.config.ts runs this file on XState's production build.

import { connect } from 'glimse/xstate';
import { describe, expect, onTestFinished, test } from 'vitest';
import { createActor, createMachine } from 'xstate';
import type { AnyActorRef } from 'xstate';
import { mount } from './support/app';
import { flush, freshId, machines } from './support/panel';

test('a connected actor is listed, as on the development build', async () => {
  await mount(null);
  const machine = createMachine({ id: freshId('toggle'), initial: 'off', states: { off: {}, on: {} } });
  const actor = connect(createActor(machine).start());
  onTestFinished(() => {
    actor.stop();
  });
  await flush();

  expect(await machines()).toEqual([machine.id]);
});

// The development build throws when the actor reads its snapshot here. The production build gives undefined.
describe('an actor that connects itself while XState creates it', () => {
  test('comes back unchanged, is not listed, and starts', async () => {
    await mount(null);
    const returned: Array<AnyActorRef> = [];

    const machine = createMachine({
      id: freshId('self-connected'),
      context: ({ self }) => {
        returned.push(connect(self));

        return {};
      },
    });

    const actor = createActor(machine).start();
    onTestFinished(() => {
      actor.stop();
    });
    await flush();

    expect({
      unchanged: returned.map((ref) => ref === actor),
      status: actor.getSnapshot().status,
      machines: await machines(),
    }).toEqual({ unchanged: [true], status: 'active', machines: [] });
  });
});
