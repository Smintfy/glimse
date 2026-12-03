<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Site rules

Build UI from the shadcn components in `src/components/ui`.
A client component (a file with `'use client'`) can import only types from `@/site`, because `src/site.tsx` is server-only.
A value import breaks the pages in `next dev`, and `pnpm typecheck` does not find it.
Send the value as a prop from a server component.
