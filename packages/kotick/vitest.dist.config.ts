import { fileURLToPath } from 'node:url';
import { configDefaults, defineConfig } from 'vitest/config';

const PRODUCTION = 'test/production.test.tsx';
const XSTATE_PRODUCTION = 'test/xstate-production.test.tsx';

// kotick/figure is an entry of the workspace only, so no build has it.
const FIGURE = 'test/figure.test.tsx';

const XSTATE_PRODUCTION_ENTRY = fileURLToPath(import.meta.resolve('xstate'));

const file = (name: string) => fileURLToPath(new URL(`./dist/${name}.js`, import.meta.url));

/** The entries of the package as npm publishes them, in place of the source that the workspace exports. */
const BUILT = [
  { find: /^kotick$/, replacement: file('index') },
  { find: /^kotick\/xstate$/, replacement: file('xstate') },
  { find: /^kotick\/reducer$/, replacement: file('reducer') },
];

// The tests of vitest.config.ts, on the built files. Run `pnpm build` first.
export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./test/setup.ts'],
    projects: [
      {
        resolve: { alias: BUILT },
        test: { name: 'built', exclude: [...configDefaults.exclude, PRODUCTION, XSTATE_PRODUCTION, FIGURE] },
      },
      {
        resolve: { alias: BUILT },
        oxc: { jsx: { development: false } },
        test: { name: 'built production', include: [PRODUCTION], env: { NODE_ENV: 'production' } },
      },
      {
        resolve: { alias: [...BUILT, { find: /^xstate$/, replacement: XSTATE_PRODUCTION_ENTRY }] },
        test: { name: 'built xstate-production', include: [XSTATE_PRODUCTION] },
      },
    ],
  },
});
