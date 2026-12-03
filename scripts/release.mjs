// Checks the changelog of the docs site, and prepares and makes a release of glimse.
// The Releasing section of packages/glimse/AGENTS.md describes the steps.
//
// The changelog has an H2 for each version, newest first.
// When the first version is higher than the version in packages/glimse/package.json, it is the next release.
//
// Usage:
//   node scripts/release.mjs check      check that the changelog agrees with packages/glimse/package.json
//   node scripts/release.mjs prepare    list the commits since the last release, to write the next release
//   node scripts/release.mjs release    set the version of the next release in package.json, commit, and tag

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const changelogPath = 'site/src/content/docs/changelog.mdx';
const packagePath = 'packages/glimse/package.json';
const packagePaths = ['packages/glimse', ':!packages/glimse/test', ':!packages/glimse/bench'];
const versionPattern = /^\d+\.\d+\.\d+$/;

function git(...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
}

function tagExists(tag) {
  return git('tag', '--list', tag) === tag;
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

function compareVersions(a, b) {
  const [left, right] = [a, b].map((version) => version.split('.').map(Number));
  const index = left.findIndex((part, position) => part !== right[position]);

  return index === -1 ? 0 : left[index] - right[index];
}

/** The H2 sections of the changelog, newest first, with the number of list items in each. */
function parseReleases(text) {
  const lines = text.split('\n');
  const starts = lines.flatMap((line, index) => (line.startsWith('## ') ? [index] : []));

  return starts.map((start, position) => ({
    version: lines[start].slice(3),
    items: lines.slice(start + 1, starts[position + 1] ?? lines.length).filter((line) => line.startsWith('- ')).length,
  }));
}

function problems(releases, packageVersion) {
  const found = releases
    .filter((release) => !versionPattern.test(release.version))
    .map((release) => `"## ${release.version}" is not a version. Each H2 is a version, such as "## 0.1.5".`);

  const versions = releases.map((release) => release.version).filter((version) => versionPattern.test(version));

  for (const [index, version] of versions.entries()) {
    const newer = versions[index - 1];

    if (newer && compareVersions(version, newer) >= 0) {
      found.push(`${version} comes after ${newer}, so it must be lower. Put the newest version first.`);
    }
  }

  const position = versions.indexOf(packageVersion);

  if (position === -1) {
    found.push(`${packagePath} has the version ${packageVersion}, but the changelog has no section for it. Change the version only with pnpm release.`);
  }

  if (position > 1) {
    found.push(`${versions.slice(0, position).join(', ')} are above ${packageVersion}. Only one version, the next release, can be above it.`);
  }

  return found;
}

function checkedState() {
  const packageJson = readFileSync(join(root, packagePath), 'utf8');
  const version = JSON.parse(packageJson).version;
  const releases = parseReleases(readFileSync(join(root, changelogPath), 'utf8'));
  const found = problems(releases, version);

  if (found.length > 0) {
    fail(`${changelogPath} has problems:\n${found.map((line) => `- ${line}`).join('\n')}`);
  }

  const next = releases[0].version === version ? undefined : releases[0];

  return { packageJson, version, next };
}

function check() {
  console.log(`✓ The changelog agrees with ${packagePath} (${checkedState().version})`);
}

function prepare() {
  const { version, next } = checkedState();
  const tag = `v${version}`;

  if (!tagExists(tag)) {
    fail(`No git tag ${tag}. Tag the commit of the ${version} release: git tag -a ${tag} <commit> -m "glimse ${version}"`);
  }

  const commits = git('log', '--reverse', '--format=%h', `${tag}..HEAD`, '--', ...packagePaths).split('\n').filter(Boolean);

  console.log(`Last release: ${version}, tagged ${tag}.`);
  console.log(
    next
      ? `Next release: ${next.version}, with ${next.items} lines.`
      : `Next release: none. Add a section for it at the top of ${changelogPath}.`,
  );
  console.log(`\n${commits.length} commits since ${tag} change packages/glimse, without its tests and benchmarks.\n`);

  for (const commit of commits) {
    const message = git('show', '--no-patch', '--format=%h %s%n%b', commit)
      .split('\n')
      .filter((line) => !line.startsWith('Co-Authored-By:'));

    const files = git('show', '--name-only', '--format=', commit, '--', ...packagePaths).split('\n');

    console.log(`${message.join('\n    ').replaceAll(/ +$/gm, '').trimEnd()}\n    Files: ${files.join(', ')}\n`);
  }

  console.log('Follow the steps in the Releasing section of packages/glimse/AGENTS.md to write the lines.');
}

function tagAndExplain(version) {
  git('tag', '-a', `v${version}`, '-m', `glimse ${version}`);

  console.log(`✓ Released glimse ${version} in ${git('rev-parse', '--short', 'HEAD')}, tagged v${version}.`);
  console.log('\nTo publish it, run these commands from the repository root:');
  console.log('  pnpm --filter glimse build');
  console.log('  git push --follow-tags');
  console.log('  cd packages/glimse && pnpm publish');
}

function release() {
  const { packageJson, version, next } = checkedState();

  if (!next) {
    if (tagExists(`v${version}`)) {
      console.log(`glimse ${version} is released already, and v${version} is tagged. To start the next release, run pnpm release:prepare.`);

      return;
    }

    // An earlier run stopped after its commit and before its tag.
    if (git('log', '-1', '--format=%s') === `Release ${version}`) {
      return tagAndExplain(version);
    }

    fail(`The changelog has no next release. Run pnpm release:prepare.`);
  }

  const branch = git('branch', '--show-current');

  if (branch !== 'main') {
    fail(`Release from main. The current branch is ${branch || 'none'}.`);
  }

  if (git('status', '--porcelain') !== '') {
    fail(
      'The working tree has changes. Commit or stash them first. ' +
        `If an earlier pnpm release stopped before its commit, restore ${packagePath} with git checkout, and run it again.`,
    );
  }

  if (next.items === 0) {
    fail(`The changelog has no lines for ${next.version}. Run pnpm release:prepare.`);
  }

  if (tagExists(`v${next.version}`)) {
    fail(`The tag v${next.version} exists already. Give the next release a different version.`);
  }

  const nextPackageJson = packageJson.replace(/"version": "[^"]+"/, `"version": "${next.version}"`);

  if (JSON.parse(nextPackageJson).version !== next.version) {
    fail(`Cannot find the version field in ${packagePath}.`);
  }

  writeFileSync(join(root, packagePath), nextPackageJson);
  git('add', packagePath);
  git('commit', '--quiet', '-m', `Release ${next.version}`);
  tagAndExplain(next.version);
}

const commands = { check, prepare, release };
const command = commands[process.argv[2]];

if (!command) {
  fail('Usage: node scripts/release.mjs check | prepare | release');
}

command();
