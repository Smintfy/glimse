# Vendored anti-slop rules

Source: [dmmulroy/anti-slop](https://github.com/dmmulroy/anti-slop), commit `13909c9e07590f5a85d93c62712259fe14a883f7` (2026-10-13).

The files come from the skill bundle at `skills/install-anti-slop/assets/anti-slop/` of that commit.
The project is not on npm, so the rules are copied here.

## Installed paths

- `rules/require-readable-spacing.ts` and `rules/require-safety-comment-for-type-assertion.ts` are copies without changes.
- `vendor/eslint-stylistic/` is the engine of `require-readable-spacing`. It has its own `LICENSE` and `UPSTREAM.md`.
- `LICENSE` is the MIT license of anti-slop.
- `index.ts` registers the two rules as the `anti-slop` plugin. `oxlint.config.ts` loads it.

## Local changes

`index.ts` registers only these two rules.
The repository uses `@cloudflare/oxlint-config`, and its `quality` plugin has 12 other anti-slop rules.
The remaining rules of the bundle are not copied.

The root `package.json` pins `oxlint` and `@oxlint/plugins` to the same exact version, so an upgrade moves the two together.
