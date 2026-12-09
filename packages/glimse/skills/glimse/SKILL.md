---
name: glimse
description: Sets up and uses glimse, the React development overlay that lists every state of every state machine on the page and previews any state in place. Use when a project depends on glimse or imports glimse, glimse/reducer or glimse/xstate, when code calls useMachineReducer, defineReducerMachine, defineFixtures or connect from glimse, when the user asks to add glimse, to preview or debug the states of an XState v5 or useReducer machine, to turn a useReducer reducer into a machine, or to write fixtures, and when a [glimse] console message shows or a machine is missing from the glimse panel.
---

# glimse

glimse is a development overlay for React 18 and 19. It lists each state machine on the page and all of its states, and shows any state in the running app. The package has three entries:

| Entry | Exports |
|---|---|
| `glimse` | `<Glimse />`, the overlay. Mount it once. |
| `glimse/reducer` | `defineReducerMachine`, `useMachineReducer`, and `defineFixtures`, for `useReducer` machines. It needs only React. |
| `glimse/xstate` | The hooks of `@xstate/react` with the same names and signatures, `connect`, and `defineFixtures`, for XState v5 machines. |

An app can use both adapters. In a production build, `<Glimse />` renders nothing, and the bundler removes the registry and the panel. Do not remove `<Glimse />` or change imports before you deploy.

Use only the API in this file. Do not guess the API of glimse from XState or other libraries. The examples import from `src` through the `@/` alias. Use the import style of the project.

In a project without TypeScript, leave out the type arguments, `satisfies`, the interfaces, the type annotations, and the `type` imports. Keep the empty first call of `defineReducerMachine()({ … })`.

To set up glimse in a project that does not have it, do the steps at https://kotick.smintfy.com/install.md. If the installed glimse package has an API that this skill does not show, read the type declarations in `node_modules/glimse/dist`. They show the API of the installed version.

## Select the adapter

Connect each machine of the app with the adapter of its kind:

- If the app uses `xstate` 5.28 or later with `@xstate/react` 6.1 or later, connect its machines with `glimse/xstate`.
- If a component keeps a union of states in `useReducer`, with one key that holds the name of the state, connect it with `glimse/reducer`.
- A `useReducer` state can have no key that holds the name of the state, such as a state with the flags `isLoading` and `error`. It is not a machine, but it is a candidate for a machine. Tell the user about it, and change it only when the user agrees.
- XState v4, Zustand, Redux, and other state libraries do not work. glimse needs a machine that declares its states.

Write a new machine with the adapter that the user named. If the user named no adapter, use the adapter that the app already uses, or `glimse/reducer` if the app has no machine, because it needs no other package. Do not change a machine into the other kind unless the user asks.

Each adapter has a section of its own, [Reducer machines](#reducer-machines) and [XState machines](#xstate-machines). Read the section of each adapter that you use.

## Reducer machines

Use this section for `glimse/reducer`.

### Convert a switch reducer

A `switch` reducer has one branch for each event. A machine has one handler for each state and event.

1. Make the state a union with one key that holds the name of the state. That key is the `discriminant`. If the state has flags, such as `isLoading` and `error`, make one state for each status that the flags show.
2. For each branch of the `switch`, write a handler under each state in which the event is valid. Leave the handler out of the other states, and they ignore the event.
3. Move each `useEffect` that depends on the name of the state to the `effect` of that state. Change `dispatch` to `send`, and read props and hook values through `input()`.
4. Change `useReducer(reducer, initial)` to `useMachineReducer(machine, initial)`.
5. Keep the tests of the old reducer, and run them on `machine.reducer`.

`defineReducerMachine` has two calls. The first call takes the type arguments: the union of states, the union of events, and the type of the input that the effects read. The second call takes the definition. This machine of a search box starts the request in the `effect` of `loading`:

```ts
// src/machines/search.ts
import { defineReducerMachine } from 'glimse/reducer';

export type SearchState =
  | { status: 'idle' }
  | { status: 'loading'; query: string }
  | { status: 'ready'; query: string; hits: string[] };

export type SearchEvent = { type: 'SEARCH'; query: string } | { type: 'RESOLVE'; hits: string[] } | { type: 'CANCEL' };

export interface SearchInput {
  search(query: string, signal: AbortSignal): Promise<string[]>;
  onHits(hits: string[]): void;
}

export const searchMachine = defineReducerMachine<SearchState, SearchEvent, SearchInput>()({
  id: 'search',
  discriminant: 'status',
  states: {
    idle: { on: { SEARCH: (_state, event) => ({ status: 'loading', query: event.query }) } },
    loading: {
      on: {
        RESOLVE: (state, event) => ({ status: 'ready', query: state.query, hits: event.hits }),
        CANCEL: () => ({ status: 'idle' }),
      },
      effect: (state, send, input) => {
        const controller = new AbortController();
        void input()
          .search(state.query, controller.signal)
          .then((hits) => {
            if (controller.signal.aborted) return;

            send({ type: 'RESOLVE', hits });
            input().onHits(hits);
          })
          .catch((error: unknown) => {
            if (!controller.signal.aborted) throw error;
          });

        return () => controller.abort();
      },
    },
    ready: { on: { SEARCH: (_state, event) => ({ status: 'loading', query: event.query }) } },
  },
});
```

The component calls `useMachineReducer`, which returns `[state, dispatch]` as `useReducer` does. When the machine declares an input type, the hook requires `input`:

```tsx
// src/components/search-box.tsx
import { useMachineReducer } from 'glimse/reducer';
import { useSearchClient } from '@/lib/search-client';
import { searchMachine } from '@/machines/search';

export function SearchBox({ onHits }: { onHits(hits: string[]): void }) {
  const search = useSearchClient();
  const [state, dispatch] = useMachineReducer(searchMachine, { status: 'idle' }, { input: { search, onHits } });

  return (
    <input
      value={state.status === 'idle' ? '' : state.query}
      onChange={(event) => dispatch({ type: 'SEARCH', query: event.target.value })}
    />
  );
}
```

Follow these rules:

- `states` has one entry for each state name, and no other key. The discriminant has a string literal value in each member of the union.
- A handler gets `(state, event)` and returns the next state. It is pure, and it gets no input. A state ignores each event that it does not list, and a handler that returns `state` ignores its event.
- An `effect` gets `(state, send, input)`, and can return a cleanup. It starts after the commit that enters its state. Its cleanup runs after the commit that leaves the state, and when the component unmounts. After the cleanup, `send` does nothing, but other callbacks still run, so check `controller.signal.aborted` before you call them. StrictMode starts the effect, runs its cleanup, and starts it again, so cancel a request in the cleanup, and ignore the rejection that the cancel causes. The `loading` effect above does these things with `AbortController`.
- A handler that returns a new object with the same state name does not start the effect again. The effect keeps the `state` object that it started with, so it does not get the new values.
- `input()` returns the newest input that the component gave the hook. A new input does not restart an effect.
- Send the result of async work with `send` from an `effect`. Do not `await` in an event handler or in a function of a context provider and then `dispatch` the result. Do not `dispatch` the result from a component `useEffect`. During a preview, glimse blocks `dispatch` and does not replay the events, so the machine stays in the loading state.
- Call `useMachineReducer` in place of `useReducer`. Do not give `machine.reducer` to `useReducer`. Then no effect runs, and the panel does not list the component.
- Call `useMachineReducer` only in client components. Server code can import the machine file and call `machine.reducer`.
- Start a side effect that belongs to a state, such as a toast after a submit, in the `effect` of that state, not in an event handler. During a preview, glimse blocks the event, but the rest of the event handler runs. An `effect` does not run during a preview. If a side effect must stay in an event handler, tell the user.
- A side effect can belong to one transition, such as a toast only when the user completes a step. A reducer machine has no action for a transition. If no other transition enters the target state, start the side effect in the `effect` of that state. If not, keep it in the event handler, and tell the user.

### Convert useState values

A component that keeps a flow in `useState` values becomes a reducer machine with the same states. The machine replaces the values, and the setter calls become events.

1. List the states that the UI shows, such as `idle`, `submitting`, and `failed`. Make the state a union with one key that holds the name of the state, such as `status` or `step`. Put each value only in the states that use it, for example `error` only in `failed`.
2. Make an event for each thing that the user or the app does, such as `{ type: 'SUBMIT' }`. Write a handler under each state in which the event is valid.
3. Move each `useEffect` that starts async work or that depends on the state to the `effect` of its state.
4. Replace the `useState` calls with one `useMachineReducer(machine, initial)` call, and change each setter call to a `dispatch` of an event.
5. A value that does not depend on the state can stay in `useState`, such as a flag of an animation.

Define the machine with `defineReducerMachine`, and follow the rules in [Convert a switch reducer](#convert-a-switch-reducer).

### Write fixtures for reducer machines

Each key is a state name, and each value is a whole state object whose discriminant is that key. The keys are optional. `satisfies CompleteFixtures<typeof machine>` requires a fixture for each state:

```ts
// src/debug/fixtures.ts
import { defineFixtures, type CompleteFixtures } from 'glimse/reducer';
import { searchMachine } from '@/machines/search';

const fixtures = [
  defineFixtures(searchMachine, {
    idle: { status: 'idle' },
    loading: { status: 'loading', query: 'linen' },
    ready: { status: 'ready', query: 'linen', hits: ['Linen tote'] },
  } satisfies CompleteFixtures<typeof searchMachine>),
];

export default fixtures;
```

## XState machines

Use this section for `glimse/xstate`.

### Connect XState machines

1. Change each import from `@xstate/react` to `glimse/xstate`. Search the source for `@xstate/react` to find all of them. A component that keeps the old import works, but the panel does not list its machine.

   ```diff
   - import { useMachine, useSelector, createActorContext } from '@xstate/react';
   + import { useMachine, useSelector, createActorContext } from 'glimse/xstate';
   ```

2. Wrap each actor that the app creates outside React with `connect()`. Use the actor that `connect()` returns everywhere in the app, for example in `useSelector(sessionActor, …)`.

   ```ts
   import { createActor } from 'xstate';
   import { connect } from 'glimse/xstate';
   import { sessionMachine } from '@/machines/session';

   export const sessionActor = connect(createActor(sessionMachine).start(), { id: 'session' });
   ```

3. Give each machine an `id` in its definition. Without one, glimse makes an id from the states and the context keys, and that id changes when they change.
4. Add this rule to the ESLint or Oxlint config of the project, so that new imports from `@xstate/react` fail:

   ```js
   'no-restricted-imports': [
     'error',
     { name: '@xstate/react', message: 'Import the XState hooks from glimse/xstate, so that the panel lists the machine.' },
   ],
   ```

   If the project uses another linter, add the rule of that linter that blocks an import by name. If the project has no linter, or its linter has no such rule, do not add a linter. Tell the user that no rule blocks new imports from `@xstate/react`.

The hooks and `createActorContext` take one more option, `debug`, and `connect()` takes the same object as its second argument. `debug: { label }` names an instance in the panel. `debug: { id }` replaces the machine id. `debug: { disabled: true }` keeps the actor out of glimse.

### Write an XState machine

A component that keeps a flow in `useState` values becomes an XState v5 machine with the same states:

1. Write the machine with `setup()` and `createMachine()` from `xstate`, in a file of its own, and give it an `id`. Make a state for each step or status that the UI shows, and put the values that the states use in `context`.
2. Make an event for each thing that the user or the app does, such as `{ type: 'SUBMIT' }`. Handle the event in each state in which it is valid.
3. Start async work with an invoked `fromPromise` actor in the state that waits for it, not in a `useEffect`. During a preview, glimse does not start invoked actors, so the previewed state stays on the page.
4. In the component, replace the `useState` calls with `useMachine` from `glimse/xstate`, and change each setter call to a `send` of an event.
5. A value that does not depend on the state can stay in `useState`, such as a flag of an animation.
6. Start a side effect that belongs to a state, such as a toast after a submit, in an entry action of that state, not in an event handler. A side effect can belong to one transition, such as a toast only when the user completes a step. Start it in the `actions` of that transition. During a preview, glimse blocks the event, but the rest of the event handler runs. If a side effect must stay in an event handler, tell the user.

### Write fixtures for XState machines

Each key is a leaf id, the dot path to a state without child states, such as `payment.error`. Each value is `{ context }`, with the full context type of the machine:

```ts
// src/debug/fixtures.ts
import { defineFixtures } from 'glimse/xstate';
import { checkoutMachine } from '@/machines/checkout';

const items = [{ id: 'sku_1', name: 'Linen tote', price: 2400, qty: 2 }];
const card = { number: '4242 4242 4242 4242', expiry: '12/30', cvc: '123' };

const fixtures = [
  defineFixtures(checkoutMachine, {
    'payment.error': { context: { items, card: { ...card, number: '4000 0000 0000 0002' }, error: 'Card declined' } },
    'payment.success': { context: { items, card, receiptId: 'rcpt_123' } },
  }),
];

export default fixtures;
```

## Load the fixtures

A fixture gives data to a state that the user has not visited yet, such as an error. Without a recording or a fixture, a reducer machine cannot preview the state, and an XState machine uses the live context and logs a warning. When a state has a recording and a fixture, a preview uses the recording. To preview the fixture, select **Fixture** in the **Context source** menu of the **Context** tab. glimse keeps the recordings in the `sessionStorage` of the tab, so they stay after a reload until the tab closes.

Put the fixture sets of all machines in an array, in a file of their own, and make the array the default export. Give the array a name, because some lint configs, such as `eslint-config-next`, do not allow an anonymous default export. [Write fixtures for reducer machines](#write-fixtures-for-reducer-machines) and [Write fixtures for XState machines](#write-fixtures-for-xstate-machines) show the sets.

Give `<Glimse />` a loader with a development check, so that production builds do not have the fixtures. Put the loader in a `const` at module scope. A function made during render is new on each render, and glimse calls it again each time.

```tsx
import { Glimse } from 'glimse';

const fixtures = import.meta.env.DEV ? () => import('@/debug/fixtures') : undefined;

export function DevTools() {
  return <Glimse fixtures={fixtures} />;
}
```

That check is for Vite. In Next.js and other bundlers, use `process.env.NODE_ENV !== 'production'`. Do not use `process.env` in Vite, because a default Vite app does not have the Node.js types.

A file with sets for both adapters imports one `defineFixtures` under another name, for example `import { defineFixtures as defineReducerFixtures } from 'glimse/reducer'`. On the **Context** tab of a machine page, **Copy context** copies the shown state as JSON. For a reducer machine, the JSON is a fixture. For an XState machine, it is the value of `context`.

## Next.js

`glimse` and `glimse/xstate` start with `'use client'`. `glimse/reducer` has no directive, so a server component or a route handler can import a machine file and call `machine.reducer`.

In the App Router, render the overlay in the root layout, after `{children}`. A server component cannot give a function to a client component, so render `<Glimse fixtures={…} />` in a client component. Until the fixtures file exists, leave out the `fixtures` prop:

```tsx
// src/components/dev-tools.tsx
'use client';

import { Glimse } from 'glimse';

const fixtures = process.env.NODE_ENV !== 'production' ? () => import('@/debug/fixtures') : undefined;

export function DevTools() {
  return <Glimse fixtures={fixtures} />;
}
```

```tsx
// src/app/layout.tsx
import type { ReactNode } from 'react';
import { DevTools } from '@/components/dev-tools';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <DevTools />
      </body>
    </html>
  );
}
```

Call `useMachineReducer`, the hooks of `glimse/xstate`, and `createActorContext()` only in client components. In the Pages Router, render `<Glimse />` in `pages/_app.tsx`. On the server, glimse does nothing, and the overlay mounts after hydration.

## Verify

1. Run the type check of the project. It checks the machine definitions, the `input` of the hook, and the keys and values of the fixtures. A project without TypeScript has no type check. In such a project, step 4 shows a `[glimse]` message for each fixture with an incorrect key or discriminant. On the page of each machine, the states without a fixture match `[data-leaf]:not(:has([data-kind="fixture"]))`.
2. If you can control a browser, open the app in development, and run this in the page. The result is the list of machine ids, such as `['search']`. Each machine must be in it.

   ```js
   (async () => {
     const shadow = document.querySelector('[data-glimse-root]')?.shadowRoot;
     shadow.querySelector('button[aria-label^="Glimse"]').click();
     await new Promise((resolve) => setTimeout(resolve, 300));

     return [...shadow.querySelectorAll('[data-machine]')].map((row) => row.getAttribute('data-machine'));
   })();
   ```

   The script waits after the click, because the panel renders after the script gives control back to the page. If the script fails because `shadow` is `undefined`, `<Glimse />` is not mounted, or the page is from a production build.

   The closed overlay is a tile, and the click opens its toolbar and the panel on the machine list. The overlay keeps its state in `localStorage` under `glimse:ui`: the open toolbar, a hidden panel, and the machine whose page the panel shows. So the click can close the toolbar, and the panel can open on a machine page, which has no list. To start with the closed tile, remove that key and reload the page.
3. If you changed a component into a machine, do the steps in [Check a changed component](#check-a-changed-component).
4. Read the browser console after each page load and after each preview. Some browser tools show only the newest messages, and they do not show the messages of the steps before. glimse writes nothing when it works. Each message that starts with `[glimse]` tells you about a problem. If you cannot read the console, tell the user that you did not check it.

| Message starts with | Fix |
|---|---|
| `A machine has no id` | Add an `id` to the machine, or set `debug: { id }` on the hook or on `connect()`. |
| `connect() was given an actor that a hook already registers` | Remove the `connect()` call, and set `debug` on the hook. |
| `No recorded or fixture context for` | Visit the state in the app, or write a fixture for it. |
| `Can't preview "…" on "…": it has no recorded or fixture context` | Visit the state in the app, or write a fixture for it. |
| `Fixtures for "…" name "…", which isn't a leaf state` | Use leaf ids, such as `payment.error`. |
| `The fixture of "…" on "…" isn't in the "…" state` | Give each fixture the discriminant of its key. |
| `"…" has no state "…", so the set leaves its fixture out` | Use the state names of the machine as keys. |
| `"…" is in "…", which its definition doesn't declare` | Add the state to `states`, or correct the handler or the initial state. |
| `The fixtures loader failed` | Correct the error that follows the message. |
| `Expected fixtures to be an array` | Make the default export of the fixtures file an array of sets from `defineFixtures()`. |
| `Dropped an event without a string type` | Send events as objects, such as `send({ type: 'SUBMIT' })`. |
| `Two versions of glimse are on this page` | Install one version. `npm ls glimse` finds the package that brings in the other one. |
| Other messages, such as `Can't preview` or `Can't follow` | Reload the page. If the message shows again, tell the user to report it. |

If a machine is not in the panel, check these causes:

- `<Glimse />` is not mounted.
- A component imports the hook from `@xstate/react`.
- An actor from `createActor()` does not go through `connect()`.
- A component gives `machine.reducer` to `useReducer`.
- The instance has `debug: { disabled: true }`.

### Check a changed component

A machine ignores an event in each state that does not handle it, so a changed component can do less than the old code. Do these steps for each component after [Convert a switch reducer](#convert-a-switch-reducer), [Convert useState values](#convert-usestate-values), or [Write an XState machine](#write-an-xstate-machine):

1. Compare each state of the machine with the old code. Find the events that the old code handled while the UI showed the state, but that the state ignores. For example, the old code accepted text in an input during a submit, and `submitting` has no handler for it.
2. If you can control a browser, use the component in the app with no preview, and go to each state. Make sure that the UI, the async results, and the side effects are the same as before. If you cannot control a browser, tell the user that you did not use the component.
3. Correct each difference that you found. If a difference must stay, tell the user what the component did before and what it does now.

### Drive the panel from a script

To check a preview, drive the panel from a script in the page. These selectors are in the shadow root of `[data-glimse-root]`. After each click, wait for the panel to render, for example with `await new Promise((resolve) => setTimeout(resolve, 300))`.

| Selector | What it is |
|---|---|
| `button[aria-label^="Glimse"]` | The tile, and the **Close** button of the open toolbar. Click it to open the toolbar and the panel, or to close them. `aria-expanded` is `"true"` while the toolbar is open, also when the panel is hidden. |
| `section[aria-label="Glimse"]` | The panel. It is in the shadow root only while it shows. `data-page` is `machines` for the machine list, `machine` for a machine page, `settings` for the settings, or `shortcuts` for the keyboard shortcuts. |
| `button[aria-label="Pick a machine"]` | The **Pick a machine** tool of the open toolbar. Click it to start a pick, and click it again to stop it. `aria-pressed` is `"true"` during a pick. During a pick, a layer over the page takes all clicks. The panel is hidden until you click a component. That click opens the page of its machine in the panel, and the pick goes on. After a machine, a click on the tool stops the pick and keeps the panel, so the page gets clicks again. |
| `button[aria-label="Machines"]` | The **Machines** tool of the open toolbar. Click it to hide the panel, or to show it again. On the settings page, it shows the machines again. During a pick, it stops the pick and keeps the page of the panel. `aria-pressed` is `"true"` while the panel shows the machine list or a machine page and no pick is on. |
| `button[data-machine]` | A row of the machine list. `data-machine` holds the machine id. Click it to open the page of the machine. |
| `button[aria-label="Back"]` | Goes back from a machine page to the machine list. |
| `[data-part="close"]` | The close button of a panel beside a picked component. Click it to close the panel. It also stops a pick. The panel at the toolbar has no close button. |
| `[role="tab"]` | A tab of a machine page. `data-tab` is `states`, `context`, or `events`. Click a tab to show it. The shown tab has `aria-selected="true"`. The parts of the other tabs stay in the shadow root, so the selectors below work on each tab. |
| `[data-leaf]` | A state of the shown machine, on the **States** tab. `data-leaf` holds the leaf id, such as `payment.error`. Click it to preview the state, and click it again to release the preview. A previewed state has `aria-selected="true"`. A state that has no data for a preview has `aria-disabled="true"`, and a click on it does nothing. |
| `[data-leaf] [data-kind]` | The data of a state. `data-kind` is `recorded`, `fixture`, or `none`. A state with a recording and a fixture has one element for each. |
| `select[aria-label="Context source"]` | The source of the context of a preview, on the **Context** tab: `recorded`, `fixture`, or `live`. It is in the shadow root only when more than one source has data. To change the source, set `value`, and dispatch a `change` event. |
| `[data-testid="glimse-json"]` | The context of the shown state, on the **Context** tab. Its text is not JSON. Each row is `key: value`, and an object at level 3 or lower shows only `{…}`. |
| `[data-part="log-entry"]` | A row of the blocked events, on the **Events** tab. These are the events that the UI sent during a preview. |

During a preview, read the page to check that it shows the state. Then release the preview, so that the app shows the real state again. The panel can be over the part of the page that you read or click. To move it out of the way, click `button[aria-label="Machines"]`, which hides the panel and keeps the preview.

## Tests

Test runners set `NODE_ENV` to `test`, so glimse works in tests as in development. Without a preview, the hooks behave as without glimse, so the tests do not have to change. To turn the overlay off, mock `glimse` in the setup file. For `glimse/xstate`, also mock it as this Vitest example shows:

```ts
// vitest.setup.ts
import { vi } from 'vitest';

vi.mock('glimse', () => ({ Glimse: () => null }));

vi.mock('glimse/xstate', async (importOriginal) => ({
  ...(await importOriginal<typeof import('glimse/xstate')>()),
  ...(await vi.importActual<typeof import('@xstate/react')>('@xstate/react')),
  connect: <TActor>(actor: TActor) => actor,
}));
```

Do not mock `glimse/reducer`, because its hook runs the transitions and effects of the app. To test the transitions of a reducer machine, call `machine.reducer(state, event)` with no React. A state that does not list the event returns the same object, so `toBe(state)` checks that the state ignores the event.

## Props of the overlay

All props of `<Glimse />` are optional.

| Prop | Type | Default | Use |
|---|---|---|---|
| `position` | `'top-left' \| 'top-center' \| 'top-right' \| 'center-left' \| 'center-right' \| 'bottom-left' \| 'bottom-center' \| 'bottom-right'` | `'bottom-right'` | The position of the tile, the toolbar, and the panel: a corner of the page, or the center of an edge. |
| `defaultOpen` | `boolean` | `false` | Opens the toolbar and the panel on the first visit. |
| `shortcut` | `string \| false` | `'alt+s'` | The keys that open and close the toolbar and the panel, such as `ctrl+shift+d`. `false` turns it off. |
| `fixtures` | `FixtureSet[]` or a loader | None | The fixture sets, or a function that imports them. |
| `portalTarget` | `Element \| ShadowRoot` | `document.body` | The element that gets the overlay. Use `document.documentElement` when `body` has a `transform`, a `filter` or `contain`. |

## Limits of a preview

- The real machine continues to run. When the user releases a preview, the app shows the real state at that time.
- Events that the UI sends during a preview go to the **Events** tab of the panel, not to the machine.
- The machine effects of the previewed state do not run. For XState, these are invoked actors, delayed transitions, and entry actions. For a reducer machine, this is the `effect` of the state. Component effects that react to the state do run.
- Child actors of an XState machine are listed under their parent, but they cannot be previewed. History states cannot be selected.
- glimse checks only the name of a reducer state. A recording from before you added a field to a state does not have that field.
