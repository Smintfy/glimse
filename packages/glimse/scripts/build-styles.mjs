// Compiles styles.css with Lightning CSS and writes the minified CSS to src/styles.generated.ts.
// The CSS goes into a TypeScript module, so every bundler gets it as a string, with no CSS pipeline.
//
// Usage:
//   node scripts/build-styles.mjs            write the file
//   node scripts/build-styles.mjs --check    exit 1 when the file is stale
//   node scripts/build-styles.mjs --watch    write the file again on each change to styles.css

import { browserslistToTargets, Features, transform } from 'lightningcss';
import { existsSync, readFileSync, watch, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parseArgs } from 'node:util';

const root = join(import.meta.dirname, '..');
const input = join(root, 'styles.css');
const output = join(root, 'src/styles.generated.ts');

/**
 * The oldest browsers that have color-mix(), which the overlay needs for its fills.
 * Lightning CSS writes nested rules as flat rules for them, because they have no CSS nesting.
 */
const targets = browserslistToTargets(['chrome 111', 'edge 111', 'firefox 113', 'safari 16.2']);

// The root dev scripts give their arguments, such as Vite's --port, to each dev script, so unknown options are ignored.
const { values } = parseArgs({
  options: { check: { type: 'boolean', default: false }, watch: { type: 'boolean', default: false } },
  strict: false,
});

function generate() {
  const { code: bytes } = transform({
    filename: input,
    code: readFileSync(input),
    minify: true,
    targets,
    // The overlay has no light-dark() color, so color-scheme needs no fallback variables for it.
    exclude: Features.LightDark,
  });

  const code = bytes.toString();
  const rem = code.match(/[\d.]+rem\b/);

  if (rem) {
    throw new Error(`The CSS contains ${rem[0]}. Use px, because the page sets the root font size.`);
  }

  return `// Generated from styles.css by scripts/build-styles.mjs. Do not edit it.
// Run \`pnpm --filter glimse styles\` to write it again.

/** It is a function, so production builds can remove it. */
export function overlayStyles(): string {
  return ${JSON.stringify(code.trim())};
}
`;
}

function current() {
  return existsSync(output) ? readFileSync(output, 'utf8') : '';
}

function write() {
  const next = generate();

  if (next === current()) {
    return false;
  }

  writeFileSync(output, next);

  return true;
}

const name = relative(root, output);

if (values.check) {
  if (generate() !== current()) {
    console.error(`${name} is stale. Run pnpm --filter glimse styles.`);
    process.exit(1);
  }
} else if (values.watch) {
  const rebuild = () => {
    try {
      if (write()) {
        console.log(`[styles] wrote ${name}`);
      }
    } catch (error) {
      console.error(`[styles] ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  rebuild();
  // Editors often save with a rename, so the watcher follows the directory, not the file.
  watch(root, (_event, file) => file === 'styles.css' && rebuild());
  console.log('[styles] watching styles.css');
} else {
  console.log(write() ? `Wrote ${name}.` : `${name} is up to date.`);
}
