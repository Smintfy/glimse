// Fails when a margin, padding, gap or space class in site/src is not on the spacing scale of the docs.
// The scale is 2, 4, 6, 8, 12, 16, 24, 32, 48 and 64 px: the Tailwind steps 0.5, 1, 1.5, 2, 3, 4, 6, 8, 12 and 16.
// The named steps come from the @theme block of src/app/site.css, such as my-block-gap and pt-nav-start.
// The check also fails when a named step has the name of a Tailwind keyword. A token named block makes inline-block also set a width.
// An arbitrary value passes only when it calculates from tokens, such as mb-[calc(var(--spacing-block-gap)+14px)].
//
// Usage:
//   node scripts/spacing-check.mjs

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const site = join(import.meta.dirname, '..');
const src = join(site, 'src');

const steps = new Map([
  ['0.5', 2],
  ['1', 4],
  ['1.5', 6],
  ['2', 8],
  ['3', 12],
  ['4', 16],
  ['6', 24],
  ['8', 32],
  ['12', 48],
  ['16', 64],
]);

const tokens = [...readFileSync(join(src, 'app/site.css'), 'utf8').matchAll(/--spacing-([\w-]+):/g)].map(([, name]) => name);

// The display values and the size keywords of Tailwind. A spacing token with one of these names changes the classes that use the keyword, such as inline-block or inline-flex.
const keywords = new Set(['block', 'flex', 'grid', 'table', 'contents', 'flow-root', 'list-item', 'hidden', 'full', 'screen', 'auto', 'min', 'max', 'fit', 'px', 'dvh', 'svh', 'lvh', 'dvw', 'svw', 'lvw', 'lh']);

const named = new Set(['0', 'px', 'auto', 'full', ...tokens]);

// The demo apps copy the spacing of a product, not the spacing of the docs.
const exempt = new Map([
  ['components/demo/checkout-screens.tsx', 'a demo app'],
  ['components/demo/onboarding-steps.tsx', 'a demo app'],
  ['components/demo/radio-card.tsx', 'a control of the demo apps'],
  ['components/demo/demo-page.tsx', 'the stage of a demo page, with room for the docked overlay'],
  ['components/docs/panel-demo/dashboard-app.tsx', 'a demo app'],
  ['components/docs/panel-demo/skeleton-app.tsx', 'a demo app'],
  ['components/docs/panel-demo/uploads-app.tsx', 'a demo app'],
  ['components/docs/panel-demo/cursor.tsx', 'the drawing of a pointer'],
  ['components/docs/concepts/orders-sketch.tsx', 'a drawing that scales with its font size'],
  ['components/ui/input.tsx', 'only the demo apps use inputs'],
  ['components/ui/accordion.tsx', 'its padding reaches only the checkout demo, because the props table sets its own'],
]);

// One class each, with the reason it is off the scale.
const allowed = new Map([['components/demo/demo-window.tsx pb-24', 'the 96px below the app leave room for the docked overlay']]);

const utility = /(?<![\w-])-?(?:[\w-]+:)*(?:gap-x|gap-y|space-x|space-y|gap|m[xytblrse]?|p[xytblrse]?)-(\[[^\]]+\]|\([^)]+\)|[\w.]+(?:-[\w.]+)*)/g;

function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);

    if (entry.isDirectory()) return files(path);

    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

function onScale(value) {
  if (steps.has(value) || named.has(value)) return true;

  return value.startsWith('(') || (value.startsWith('[') && /var\(|--spacing/.test(value));
}

function nearest(value) {
  const px = /^\[(-?[\d.]+)px\]$/.exec(value)?.[1] ?? (Number.isNaN(Number(value)) ? undefined : Number(value) * 4);

  if (px === undefined) return 'a step of the scale or a token';

  const [step] = [...steps].sort(([, a], [, b]) => Math.abs(a - px) - Math.abs(b - px))[0];

  return `${step} (${steps.get(step)}px)`;
}

const clashes = tokens.flatMap((name) =>
  keywords.has(name) ? [`src/app/site.css --spacing-${name} has the name of a Tailwind keyword. Give it another name.`] : [],
);

const problems = files(src).flatMap((path) => {
  const file = relative(src, path);

  if (exempt.has(file)) return [];

  return readFileSync(path, 'utf8')
    .split('\n')
    .flatMap((line, index) =>
      [...line.matchAll(utility)].flatMap(([match, value]) =>
        onScale(value) || allowed.has(`${file} ${match.replace(/^-/, '')}`)
          ? []
          : [`src/${file}:${index + 1} ${match} is not on the spacing scale. Use ${nearest(value)}.`],
      ),
    );
});

if (clashes.length > 0 || problems.length > 0) {
  console.error([...clashes, ...problems].join('\n'));
  process.exit(1);
}

console.log('All margin, padding and gap classes are on the spacing scale.');
