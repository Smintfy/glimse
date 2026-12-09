# glimse

A development overlay for React apps that keep their state in XState v5 machines or in reducer machines.
Each kind of machine has its own adapter, `glimse/xstate` and `glimse/reducer`, and neither is the default.
The README says what the overlay does for a developer.

## Layout

| Path | Contents |
|---|---|
| `src/index.tsx` | The `glimse` entry: `<Glimse />` and its types |
| `src/xstate.ts` | The `glimse/xstate` entry: the hooks, `connect()`, `defineFixtures()` and their types |
| `src/reducer.ts` | The `glimse/reducer` entry: `defineReducerMachine()`, `useMachineReducer()`, `defineFixtures()` and their types. It has no directive, so server code can import a machine file |
| `src/figure.tsx` | The `glimse/figure` entry of the workspace: `<GlimseFigure />`, the real panel open on one page, for the docs site. It is no build entry, so no package has it |
| `src/types.ts` | The types that the core, the overlay and the adapters share, and the props of `<Glimse />` |
| `src/core/` | The registry, one per page, and the stores it composes |
| `src/components/` | The overlay: the React components in the shadow root. `glimse.tsx` mounts it. They use the classes of `styles.css`. `kit.tsx` holds the small parts that more than one component uses |
| `src/hooks/` | The overlay's React hooks, one hook per file |
| `src/shared-hooks/` | The React hooks that the overlay and the adapters share, one hook per file. They import only React and the core |
| `src/utils/` | The overlay's modules that are not React: settings, shortcuts, formatting, the shadow host |
| `src/styles.generated.ts` | Generated from `styles.css`. Do not edit it |
| `styles.css` | The overlay's CSS, as plain classes with nested rules. Its sizes are in px. The overlay is in a shadow root, so its class names are short |
| `scripts/build-styles.mjs` | Compiles `styles.css` with Lightning CSS into `src/styles.generated.ts`. It stops when the CSS has a size in rem |
| `scripts/dev-function.ts` | A step of the build. It moves the development code of each entry into one function, so that a production build of an app has one unused function to remove |
| `src/xstate/` | The XState adapter. The hooks and `connect()` give the app a proxy of each actor, and give the registry a handle |
| `src/reducer/` | The reducer adapter. Its runtime is production code: `machine.ts` holds the types, `defineReducerMachine()` and the compiled reducer, and imports nothing. `runtime.ts` holds the production hook. `hook.ts` is the only `'use client'` module, and the build packs each of the two as its own file |
| `test/<feature>.test.tsx` | Black-box tests, one feature per file |
| `test/<feature>/` | A feature whose conditions outgrow one file, one file per condition, such as `test/observers/` |
| `test/support/` | Helpers for those tests |

File names are kebab-case, also for components.
The overlay (`components/`, `hooks/` and `utils/`) and the adapters (`xstate/` and `reducer/`) never import each other, and an adapter never imports the other adapter.
`pnpm lint` enforces the layers and what each entry exports. Its message says where an import belongs.

## Tests

A test uses glimse the way an app does, and asserts what a developer sees.
It imports `glimse`, `glimse/xstate` and `glimse/reducer` by name, never a file in `src/`, and it uses no mocks.
`pnpm lint` enforces the mechanical part of these rules.
Before you write, change or review a test, read [the test rules](.claude/skills/writing-tests/SKILL.md).
They explain each rule, the file layout and the test helpers.

## Checks

No CI runs the tests. Before a commit, run `pnpm typecheck` and `pnpm test` from its root.
`pnpm test` runs `pnpm lint` first.
It also fails when `src/styles.generated.ts` is stale.
After a change to `styles.css`, run `pnpm --filter glimse styles`.
`pnpm dev` does this on each change. Commit the generated file with the change.
After a change to `src/`, also run `pnpm test:matrix` and `pnpm check:bundles`.
They need network access and take a few minutes.
After a change to `tsdown.config.ts` or to `scripts/dev-function.ts`, run `pnpm check:bundles` and `pnpm --filter glimse test:dist`.
`test:dist` builds the package, and runs the tests on the built files.
An entry selects its development code at the top level, with `const name = process.env.NODE_ENV !== 'production' ? development : production`.
The build stops when `development` is not one name, and when production code also uses that name.

## Releasing

The changelog is `site/src/content/docs/changelog.mdx`. It has an H2 for each version, newest first.
When its first version is higher than the version in `package.json`, that version is the next release.
The docs site marks the next release as not released.

To prepare a release:

1. Run `pnpm release:prepare` from the repository root.
   It lists the commits since the last release that change this package.
2. If the changelog has no section for the next release, add one at the top.
   Use the version that the user asked for, or else the next patch version.
3. Read each commit, and decide if a user of glimse sees the change.
   A new or changed prop, a changed behavior, a removed setting, and a fix get a line.
   A test, a refactor, and a change to the README or to comments get no line.
4. Write each line for a user of glimse: what changed, and what to do now.
   Link the docs page that describes the change.
5. Commit the changelog.

To release:

1. Merge the changelog into `main`, and check out `main`.
2. Run `pnpm release`.
   It sets the version in `package.json` to the next release, commits, and tags the commit.
3. When the user asks, run the commands that `pnpm release` prints.
   They build, push, and publish the package.

Do not change the version in `package.json` yourself.
