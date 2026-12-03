import cloudflare from '@cloudflare/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [cloudflare],
  env: cloudflare.env,
  categories: {
    correctness: 'error',
  },
  ignorePatterns: [
    ...cloudflare.ignorePatterns,
    '**/dist/**',
    '**/.next/**',
    '.agent/**',
    '.agents/**',
    '.claude/**',
    '.codex/**',
    '.continue/**',
    '.cursor/**',
    '.gemini/**',
    '.opencode/**',
    '.pi/**',
    '.roo/**',
    '.windsurf/**',
    'lint/anti-slop/**',
  ],
  jsPlugins: [{ name: 'anti-slop', specifier: './lint/anti-slop/index.ts' }],
  rules: {
    'anti-slop/require-readable-spacing': 'error',
    'anti-slop/require-safety-comment-for-type-assertion': 'error',
    'import/no-cycle': 'error',
    // A comment states its reason itself. It does not cite the MVP plan, because the plan will be deleted.
    // The terms are the term of the preset, the section sign, the file name of the plan, and the ids of its goals, requirements and decisions.
    'no-warning-comments': [
      'error',
      {
        location: 'anywhere',
        terms: [
          '@nocommit', '§', 'spec',
          'G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7',
          'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9', 'R10', 'R11', 'R12', 'R13', 'R14',
          'R15', 'R16', 'R17', 'R18', 'R19', 'R20', 'R21', 'R22', 'R23', 'R24', 'R25', 'R26', 'R27', 'R28',
          'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13',
          'D14', 'D15', 'D16', 'D17', 'D18', 'D19', 'D20', 'D21', 'D22', 'D23', 'D24', 'D25',
        ],
      },
    ],
    // The roles are deliberate. The tree of the overlay nests its rows in <ul role="group">, as the ARIA tree pattern does.
    // The suggested tags also render differently: <output> is inline, <fieldset> has a border, and <progress> draws its own bar.
    'jsx-a11y/prefer-tag-over-role': 'off',
  },
  overrides: [
    {
      // Each layer below lists what it may import, so a new layer is banned everywhere until a list names it.
      // A later override replaces the options of a rule that an earlier one set, so each layer repeats its whole list.
      // A file that no later override matches keeps this list. So a new directory imports almost nothing.
      files: ['packages/glimse/src/**'],
      rules: {
        'unicorn/filename-case': ['error', { case: 'kebabCase' }],
        // A namespace import of React, which is a CommonJS package, keeps an interop helper in the app's bundle.
        // xstate.ts picks each hook from the namespaces of @xstate/react and ./xstate/hooks, and both are ES modules.
        'import/no-namespace': ['error', { ignore: ['@xstate/react', './xstate/hooks'] }],
        'no-restricted-imports': ['error', { patterns: [
          { regex: '^(react|react-dom|xstate|@xstate/react)(/|$)', message: 'A new directory imports no React and no XState until its own override allows them.' },
          { group: ['../**', '!../core/**', '!../types'], message: 'A new directory imports only its own files, the core and types.ts until its own override names more.' }
        ] }]
      }
    },
    {
      // A top-level file reaches a layer with "./".
      // So "./**" can't mean "my own files" here, as it does in a directory.
      files: ['packages/glimse/src/*.ts', 'packages/glimse/src/*.tsx'],
      rules: {
        'no-restricted-imports': ['error', { patterns: [
          { regex: '^(react|react-dom|xstate|@xstate/react)(/|$)', message: 'A new top-level file imports no React and no XState until its own override allows them.' },
          { group: ['./**', '../**', '!./core/**', '!./types'], message: 'A new top-level file imports only the core and types.ts until its own override names more.' }
        ] }]
      }
    },
    {
      files: ['packages/glimse/src/core/**'],
      rules: {
        'no-restricted-imports': ['error', { patterns: [
          { regex: '^(react|react-dom|xstate|@xstate/react)(/|$)', message: 'The core is in both bundles, so it imports no React and no XState.' },
          { group: ['../**', '!../core/**', '!../types', '!../../package.json'], message: 'The core imports only its own files, types.ts and package.json.' }
        ] }]
      }
    },
    {
      // types.ts is a top-level file in the row of the core.
      // So it needs the "./" forms that the override of the core has no use for.
      files: ['packages/glimse/src/types.ts'],
      rules: {
        'no-restricted-imports': ['error', { patterns: [
          { regex: '^(react|react-dom|xstate|@xstate/react)(/|$)', message: 'The core is in both bundles, so it imports no React and no XState.' },
          { group: ['./**', '../**', '!./core/**', '!./types', '!../../package.json'], message: 'The core imports only its own files, types.ts and package.json.' }
        ] }]
      }
    },
    {
      files: ['packages/glimse/src/components/**'],
      rules: {
        'no-restricted-imports': ['error', { patterns: [
          { regex: '^(xstate|@xstate/react)(/|$)', message: 'The overlay reads actors through types.ts. Only the adapter imports XState.' },
          { group: ['../**', '!../core/**', '!../types', '!../hooks/**', '!../utils/**', '!../shared-hooks/**', '!../styles.generated'], message: 'Components import only their own files, the core, types.ts, hooks, utils, shared hooks and the styles.' }
        ] }]
      }
    },
    {
      // The overlay takes its keys on containers. The machine page moves the cursor of the tree, and a list moves the focus between its rows.
      // So a row that takes a click has no key handler of its own. The pick layer is for the pointer, and Esc ends it from a window listener.
      // A role, a tabindex or a handler added for these rules changes the DOM and the keys of the overlay.
      files: ['packages/glimse/src/components/**'],
      rules: {
        'jsx-a11y/click-events-have-key-events': 'off',
        'jsx-a11y/interactive-supports-focus': 'off',
        'jsx-a11y/no-noninteractive-element-interactions': 'off',
        'jsx-a11y/no-static-element-interactions': 'off',
      },
    },
    {
      // The list leaves out components, so it bans them.
      // A second group pattern for them would report each import twice, and a "!" in this list would silence it.
      files: ['packages/glimse/src/hooks/**', 'packages/glimse/src/utils/**'],
      rules: {
        'no-restricted-imports': ['error', { patterns: [
          { regex: '^(xstate|@xstate/react)(/|$)', message: 'The overlay reads actors through types.ts. Only the adapter imports XState.' },
          { group: ['../**', '!../core/**', '!../types', '!../hooks/**', '!../utils/**', '!../shared-hooks/**', '!../styles.generated'], message: 'Hooks and utils import only their own files, the core, types.ts, each other, shared hooks and the styles, and never components.' }
        ] }]
      }
    },
    {
      files: ['packages/glimse/src/shared-hooks/**'],
      rules: {
        'no-restricted-imports': ['error', { patterns: [
          { regex: '^(react-dom|xstate|@xstate/react)(/|$)', message: 'Shared hooks serve the overlay and the adapters, so they import no react-dom and no XState.' },
          { group: ['../**', '!../core/**', '!../types'], message: 'Shared hooks import only their own files, the core and types.ts.' }
        ] }]
      }
    },
    {
      files: ['packages/glimse/src/xstate/**'],
      rules: {
        'no-restricted-imports': ['error', { patterns: [
          { regex: '^react-dom(/|$)', message: 'The adapter renders nothing. The overlay owns the DOM.' },
          { group: ['../**', '!../core/**', '!../types', '!../shared-hooks/**'], message: 'The adapter imports only its own files, the core, types.ts and shared hooks, and never the overlay or the other adapter.' }
        ] }]
      }
    },
    {
      files: ['packages/glimse/src/reducer/**'],
      rules: {
        'no-restricted-imports': ['error', { patterns: [
          { regex: '^react-dom(/|$)', message: 'The reducer adapter renders nothing. The overlay owns the DOM.' },
          { regex: '^(xstate|@xstate/react)(/|$)', message: 'The reducer adapter imports no XState.' },
          { group: ['../**', '!../core/**', '!../types', '!../shared-hooks/**'], message: 'The reducer adapter imports only its own files, the core, types.ts and shared hooks, and never the overlay or the other adapter.' }
        ] }]
      }
    },
    {
      // Server code imports a machine file, and production builds keep this module.
      // So it stays free of React, of the core and of the other files of its own directory.
      files: ['packages/glimse/src/reducer/machine.ts'],
      rules: {
        'no-restricted-imports': ['error', { patterns: [
          { regex: '.', message: 'The definition module imports nothing, so server code can import a machine file.' }
        ] }],
        // Production browsers run this module, and Object.hasOwn() needs Safari 15.4 or Chrome 93.
        'prefer-object-has-own': 'off'
      }
    },
    {
      // An entry file lists the files that it may import.
      // "../**" is in the group because "./**" doesn't reach out of src.
      files: ['packages/glimse/src/index.tsx'],
      rules: {
        'no-restricted-imports': ['error', { patterns: [
          { regex: '^(xstate|@xstate/react)(/|$)', message: 'The overlay reads actors through types.ts. Only the adapter imports XState.' },
          { group: ['./**', '../**', '!./components/glimse', '!./types'], message: 'glimse exports <Glimse /> and its types. Test a private function through them.' }
        ] }]
      }
    },
    {
      files: ['packages/glimse/src/xstate.ts'],
      rules: {
        'no-restricted-imports': ['error', { patterns: [
          { regex: '^react-dom(/|$)', message: 'The adapter renders nothing. The overlay owns the DOM.' },
          { group: ['./**', '../**', '!./xstate/connect', '!./xstate/define-fixtures', '!./xstate/hooks', '!./xstate/options'], message: 'glimse/xstate exports the hooks, connect(), defineFixtures() and their types. Test a private function through them.' }
        ] }]
      }
    },
    {
      files: ['packages/glimse/src/reducer.ts'],
      rules: {
        'no-restricted-imports': ['error', { patterns: [
          { regex: '^react-dom(/|$)', message: 'The reducer adapter renders nothing. The overlay owns the DOM.' },
          { regex: '^(xstate|@xstate/react)(/|$)', message: 'The reducer adapter imports no XState.' },
          { group: ['./**', '../**', '!./reducer/machine', '!./reducer/hook', '!./reducer/define-fixtures'], message: 'glimse/reducer exports defineReducerMachine, useMachineReducer, defineFixtures and their types. Test a private function through them.' }
        ] }]
      }
    },
    {
      // glimse/figure is an entry of the workspace for the docs site, and no build has it.
      // It runs XState and reducer machines in the real overlay, so it may import every library and both adapters.
      // It sets the registry scope of shared hooks, which both adapters read.
      files: ['packages/glimse/src/figure.tsx'],
      rules: {
        'no-restricted-imports': ['error', { patterns: [
          { group: ['./**', '../**', '!./components/**', '!./core/**', '!./types', '!./utils/**', '!./shared-hooks/**', '!./xstate/**', '!./reducer/**'], message: 'glimse/figure imports only the overlay, the core, types.ts, utils, shared hooks and the two adapters, and never another entry.' }
        ] }]
      }
    },
    {
      // Tests use the package the way an app does.
      // The rules are in packages/glimse/.claude/skills/writing-tests/SKILL.md.
      files: ['packages/glimse/test/**'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              { regex: '(^|/)src(/|$)', message: 'Import glimse, glimse/xstate and glimse/reducer by name.' }
            ]
          }
        ],
        'no-restricted-properties': [
          'error',
          { object: 'vi', property: 'mock', message: 'No module mocks. Test through the real modules.' },
          { object: 'vi', property: 'doMock', message: 'No module mocks. Test through the real modules.' },
          { object: 'vi', property: 'hoisted', message: 'No module mocks. Test through the real modules.' },
          { object: 'vi', property: 'fn', message: 'No mock functions. Push each call into an array, then assert the array.' },
          { object: 'vi', property: 'mocked', message: 'No mock functions. Push each call into an array, then assert the array.' },
          { object: 'vi', property: 'spyOn', message: 'No spies. Assert what the code does. Read console output with watchConsole() from test/support/console.ts.' },
          { object: 'vi', property: 'stubGlobal', message: 'No stubbed globals. Set up the environment the way a page would.' },
          { object: 'vi', property: 'stubEnv', message: 'No stubbed globals. Set up the environment the way a page would.' },
          { object: 'vi', property: 'useFakeTimers', message: 'No fake clock. Fire the real event that starts the work, or wait for real time.' },
          { object: 'vi', property: 'setSystemTime', message: 'No fake clock. Fire the real event that starts the work, or wait for real time.' },
          { object: 'expect', property: 'anything', message: 'Assert the value itself.' },
          {
            object: 'globalThis',
            property: '__GLIMSE_REGISTRY__',
            message: 'The registry is private. Read what the overlay shows.'
          },
          {
            object: 'window',
            property: '__GLIMSE_REGISTRY__',
            message: 'The registry is private. Read what the overlay shows.'
          },
          {
            object: 'globalThis',
            property: '__GLIMSE_LAST_INSTANCE__',
            message: 'The instance counter is private. Read the Instance options that the overlay shows.'
          },
          {
            object: 'window',
            property: '__GLIMSE_LAST_INSTANCE__',
            message: 'The instance counter is private. Read the Instance options that the overlay shows.'
          }
        ],
        'vitest/no-restricted-matchers': [
          'error',
          {
            toBeDefined: 'Assert the value itself.',
            toBeTruthy: 'Assert the value itself.',
            'not.toBeTruthy': 'Assert the value itself.',
            toBeFalsy: 'Assert the value itself.',
            'not.toBeFalsy': 'Assert the value itself.'
          }
        ]
      }
    },
    {
      // A type test asserts with @ts-expect-error, which expect-expect can't see.
      // Such a line can read or call a member that the type lacks, and TypeScript gives that member the error type.
      files: ['packages/glimse/test/**/*.test-d.ts'],
      rules: {
        'vitest/expect-expect': 'off',
        'typescript/no-unsafe-assignment': 'off',
        'typescript/no-unsafe-call': 'off',
        'typescript/no-unsafe-member-access': 'off',
      }
    },
    {
      // A test reads what the page shows. Its helpers parse the JSON text that a test component renders, collect the attributes of the overlay with Object.fromEntries(), or read an AnyActorRef, and each gives any.
      // The tests read fields of these values and compare them with literals, as the preset lets a test file do with no-unsafe-member-access off.
      files: ['packages/glimse/test/**'],
      rules: { 'typescript/no-unsafe-return': 'off' },
    },
    {
      files: ['packages/glimse/bench/**'],
      rules: { 'vitest/expect-expect': 'off' }
    },
    {
      // The type tests, the production test and the bench compare glimse/xstate with @xstate/react export by export.
      // So they read both modules as namespaces, as xstate.ts in src does.
      files: ['packages/glimse/test/**', 'packages/glimse/bench/**'],
      rules: {
        'import/no-namespace': ['error', { ignore: ['@xstate/react', 'glimse/xstate', '../src/xstate'] }],
      },
    },
    {
      // Each docs page is an MDX module that docsPage() reads whole: its content, its metadata and its headings.
      files: ['site/src/site.tsx'],
      rules: {
        'import/no-namespace': ['error', { ignore: ['@/content/docs/*.mdx'] }],
      },
    },
    {
      // The shadcn components are copied from the registry, which imports React as a namespace.
      // They keep that form, so an update from the registry stays a small diff.
      files: ['site/src/components/ui/**'],
      rules: {
        'import/no-namespace': ['error', { ignore: ['react'] }],
      },
    },
    {
      // The context formatter and the hover styles of the docs demo tell built-in types apart: the values of a context, and CSS rules.
      // instanceof is the exact test for them.
      // Object.prototype.toString trusts Symbol.toStringTag, which an app's object can set. No single property tells the CSS rule types apart.
      files: ['packages/glimse/src/utils/format.ts', 'site/src/components/docs/panel-demo/hover-styles.ts'],
      rules: { '@nkzw/no-instanceof': 'off' },
    },
    {
      // An entry file renders into the #root element of its own index.html.
      // Without the element, createRoot() throws "Target container is not a DOM element", so a check before it adds nothing.
      files: ['examples/*/src/main.tsx', 'tests/bundles/src/main*.tsx', 'tests/no-xstate/src/main.tsx'],
      rules: { 'typescript/no-non-null-assertion': 'off' },
    },
    {
      // The fixture apps get their packages only in the copies that tests/bundles/check.mjs installs.
      // In the repository their imports resolve to nothing, so each imported value has the error type, and these rules report it.
      files: ['tests/bundles/**', 'tests/no-xstate/**'],
      rules: {
        'typescript/no-unsafe-argument': 'off',
        'typescript/no-unsafe-assignment': 'off',
        'typescript/no-unsafe-call': 'off',
        'typescript/no-unsafe-member-access': 'off',
        'typescript/no-unsafe-return': 'off',
      },
    },
    {
      // XState takes the types of a machine from setup({ types: { context: {} as Context } }), as its docs show, and never reads these values.
      // The rule reports each such assertion. The tests, the bench and the machine files of the examples, the docs demos and the bundle check define their machines that way.
      files: [
        'packages/glimse/test/**',
        'packages/glimse/bench/**',
        'examples/*/src/machines/**',
        'examples/hostile-css/src/player.ts',
        'site/src/demo/*/xstate/**',
        'tests/bundles/src/toggle.ts',
      ],
      rules: { 'typescript/no-unsafe-type-assertion': 'off' },
    },
    {
      // The package tells a developer about a problem with a console message that starts with [glimse].
      // These are the files that print one, and the other files of the package print nothing.
      files: [
        'packages/glimse/src/core/blocking.ts',
        'packages/glimse/src/core/fixtures.ts',
        'packages/glimse/src/core/recording.ts',
        'packages/glimse/src/core/registry.ts',
        'packages/glimse/src/core/warn-once.ts',
        'packages/glimse/src/hooks/use-handle-updates.ts',
        'packages/glimse/src/reducer/define-fixtures.ts',
        'packages/glimse/src/xstate/define-fixtures.ts',
        'packages/glimse/src/xstate/preview-snapshot.ts',
        'packages/glimse/src/xstate/proxy.ts',
      ],
      rules: { 'no-console': 'off' },
    },
    {
      // Command-line scripts report their progress and their failures on the terminal.
      files: ['scripts/**', 'packages/glimse/scripts/**', 'site/scripts/**', 'tests/bundles/*.mjs', 'tests/no-xstate/*.mjs'],
      rules: { 'no-console': 'off' },
    },
  ],
});
