# Tamil Fonts Converter development

## Work in this repository

- Use Bun and the version in `.bun-version`. Install with `bun install --frozen-lockfile`. Keep scripts callable directly from `package.json` and use `bun --bun run` to select the Bun runtime.
- Keep Next.js page and metadata files in `src/app`, feature logic and components in `src/features/converter`, and shared UI in `src/components`. Use the `@/` path alias for source imports.
- Use the Base UI registry configured in `components.json` for interface primitives. Reuse the existing searchable font pickers and site search. Keep form labels visible, support keyboard navigation, and use the light theme tokens in `src/app/globals.css`.
- Keep conversion in the browser and text out of URLs. Preserve both conversion route shapes, `/f/[from]/t/[to]` and `/t/[to]/f/[from]`, when changing navigation. The app's literal conversion uses the package's mapping tables from `src/features/converter/lib/convert-text.ts`. Update mapping fixtures when changing that behavior.
- For UI changes, check mobile and desktop, including picker focus, keyboard selection, and header behavior on long pages. For metadata and favicon changes, verify every app-local URL referenced by page metadata or the web manifest.

## Checks

```sh
bun --bun run --sequential lint format:check typecheck test knip build
```

GitHub Actions runs checks on push and pull request.

## Project skills

Keep project skills only in the shared `.agents/skills/` directory. When a
skill applies, read its `SKILL.md` before using it. Restore missing skill files
from `skills-lock.json` with the unversioned Skills CLI, from the repository root.

```sh
bunx --bun skills install --frozen-lockfile --agent universal
```

If `skills-lock.json` was deleted, recover the committed copy with
`git restore --source=HEAD -- skills-lock.json` before restoring the skills.

Version the lockfile. Keep generated skill directories local.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
