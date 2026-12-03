// Copies the SKILL.md that next build prerenders from src/content/docs/agent-skill.mdx to packages/glimse/skills.
// The skills CLI installs that file from the GitHub repository and from the glimse npm package.
// Run it after next build, because only the build output has the Markdown of the skill.
//
// Usage:
//   node scripts/skill-file.mjs            write the file
//   node scripts/skill-file.mjs --check    exit 1 when the file is not the same as the build output

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';

const site = join(import.meta.dirname, '..');
const input = join(site, '.next/server/app/skill.md.body');
const output = join(site, '../packages/glimse/skills/glimse/SKILL.md');
const fix = 'Run pnpm --filter site skill.';

const { values } = parseArgs({ options: { check: { type: 'boolean', default: false } } });

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (!existsSync(input)) {
  fail(`site/.next has no skill.md. ${fix}`);
}

const skill = readFileSync(input, 'utf8');

if (values.check) {
  const current = existsSync(output) ? readFileSync(output, 'utf8') : '';

  if (current !== skill) {
    fail(`packages/glimse/skills/glimse/SKILL.md is not the same as the skill on the docs site. ${fix}`);
  }
} else {
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, skill);
}
