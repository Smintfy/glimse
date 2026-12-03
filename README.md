# glimse

<!-- Restore when skills.sh lists Smintfy/glimse:
[![skills.sh](https://skills.sh/b/Smintfy/glimse)](https://skills.sh/Smintfy/glimse)
-->

A React dev overlay that previews any state of your state machines in the running app. It has an adapter for `useReducer` machines, `glimse/reducer`, and one for XState v5 machines, `glimse/xstate`.

The docs are at [glimse.smintfy.com](https://glimse.smintfy.com). For installation and usage, see the [package README](packages/glimse/README.md).

## Repository

| Path | Contents |
|---|---|
| `packages/glimse` | The package: the registry and overlay (`glimse`), the reducer adapter (`glimse/reducer`), and the XState adapter (`glimse/xstate`) |
| `examples/vite-react` | Vite and React Router. One page for each way to read a machine: `useMachine`, `createActorContext`, `useActor`, `connect()` in the header, and `useMachineReducer` on the Search page |
| `examples/hostile-css` | A page with global styles that try to change the overlay, with an XState machine and a reducer machine |
| `examples/next-app` | The Next.js App Router, with server rendering. The Feedback page is a server component that imports a reducer machine file |
| `site` | The landing page and the docs, in Next.js, deployed to [glimse.smintfy.com](https://glimse.smintfy.com). The docs pages are MDX files in `site/src/content/docs` |
| `tests/bundles` | A fixture app for the production-build check |
| `tests/no-xstate` | A fixture app with glimse and no XState, for the same check |
| `scripts` | The test matrix, and the strings that only debug code contains, for `pnpm check:bundles` and the site build |

[packages/glimse/AGENTS.md](packages/glimse/AGENTS.md) maps the source of the package: its entries, its layers, and which layers can import each other. `pnpm lint` enforces the layers.

## Development

The repository uses pnpm 12 workspaces. Install [pnpm](https://pnpm.io/installation) first. `npm install` does not work here, because `package.json` pins pnpm.

The examples use the TypeScript source of the package, so changes show without a build.

```bash
pnpm install
```

| Script | What it does |
|---|---|
| `pnpm dev` | Starts the vite-react example on port 5173, and the style watcher |
| `pnpm dev:hostile-css` | Starts the hostile-css example on port 5174, and the style watcher |
| `pnpm dev:next` | Starts the Next.js example on port 3100, and the style watcher |
| `pnpm dev:site` | Starts the site on port 3200, and the style watcher |
| `pnpm build` | Builds the package, the examples, and the site |
| `pnpm test` | Runs `pnpm lint`, checks that the changelog agrees with the version in `packages/glimse/package.json`, runs the unit, adapter, and type tests with Vitest, and builds the site |
| `pnpm typecheck` | Checks the types of the package, the examples, and the site |
| `pnpm lint` | Runs oxlint over the repository with `@cloudflare/oxlint-config`, two vendored rules in `lint/anti-slop`, and the rules in `oxlint.config.ts` |
| `pnpm test:matrix` | Runs the tests on React 18 and 19, each with the minimum and the latest XState |
| `pnpm check:bundles` | Builds apps for production with esbuild, Vite, Next.js, and React Router, with and without XState, and looks for debug code |
| `pnpm --filter glimse styles` | Writes the overlay's CSS from `styles.css` to `src/styles.generated.ts` |
| `pnpm --filter glimse bench` | Measures the cost of the adapter in development, against `@xstate/react` |

The overlay's components use the classes of `packages/glimse/styles.css`. Lightning CSS is a devDependency. It compiles that file into `src/styles.generated.ts`, and the package ships that CSS as a string. The style watcher writes the file again when `styles.css` changes. Commit the file with the change.

`test:matrix` and `check:bundles` install packages in temporary directories, so they need network access and take a few minutes. Both accept `--only <name>` to run part of the work, and `--keep` to keep the temporary directories.

Tests use the package the way an app does, with no mocks. The rules are in [writing-tests](packages/glimse/.claude/skills/writing-tests/SKILL.md), and `pnpm lint` enforces most of them.

The docs pages of the site are MDX files in `site/src/content/docs`, and `site/src/site.tsx` lists them in the order of the nav. The site build fails when a docs link goes to a page or a heading that does not exist, when a code block has a language that `@pierre/highlights` does not support, or when the build loses the overlay that the demo on the landing page shows.

In the site, build UI from the shadcn components in `site/src/components/ui`. A client component (a file with `'use client'`) can import only types from `@/site`, because `site/src/site.tsx` is server-only. A value import breaks the pages in `next dev`, and `pnpm typecheck` does not find it. Send the value as a prop from a server component.

### Before you open a pull request

No CI runs the tests, so run them from the repository root:

```bash
pnpm typecheck
pnpm test
```

After a change to `packages/glimse/src`, also run `pnpm test:matrix` and `pnpm check:bundles`. After a change to `packages/glimse/tsdown.config.ts` or `packages/glimse/scripts/dev-function.ts`, run `pnpm check:bundles` and `pnpm --filter glimse test:dist`.
