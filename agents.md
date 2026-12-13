# AGENTS.md

## Language

Write everything in English: code, comments, commit messages, docs and replies.

## Commits and pushing

Commit in small, logical steps, but **do not push after every commit**. Pushing `main` deploys the
site, so push once a batch of related work is finished and verified (`bun run ci` passes), not per
commit.

Every push to `main` starts a Vercel deployment. Pushing many times in quick succession hits
Vercel's rate limits, and the later CI runs and deployments then fail. Batch several commits into
one push, and wait for that deployment to finish before the next push.

### Commit messages

Every commit must use this exact format:

```
type(scope): What was changed
```

- `type` is one of: `feat`, `fix`, `perf`, `docs`, `style`, `refactor`, `test`, `chore`, `build`, `ci`. Use `perf` for changes that only make something faster or lighter.
- `scope` is required and names the affected area (for example `site`, `stations`, `station`, `search`, `favorites`, `shell`, `ui`, `map`, `pwa`, `deps`, `mock`, `docs`).
- The description starts with a capital letter, is one line, and says what changed in the past tense or imperative: `Add`, `Fix`, `Move`, `Remove`, `Update`.
- No merge-style or free-form messages such as `update`, `wip`, or `fix stuff`.

Examples:

```
feat(search): Add amenity filter chips to the station search
fix(favorites): Keep cached stations when the refresh times out
docs(changelog): Group entries by date
chore(deps): Bump dependencies and pin TypeScript 6.0.3
```

## Formatting and linting

Use `bun fmt` to format and `bun lint` to lint. The project has no eslint or prettier setup - Bun's
built-in formatter and linter replace them. Both scripts run through `bun --smol` to keep memory use
low. If `bun fmt` touches generated files
you did not mean to change (for example under `.svelte-kit/`), restore them with `git checkout`.

## Changelog

`src/lib/changelog.ts` is for users. List only what people notice on the site, in plain words.
Leave out internals: database queries, APIs, refactors, tooling, tests and deployment.

- One entry per UTC day: merge new changes into the day's existing release object instead of adding a second one with the same date (dates are used as keys and anchors by the `/changelog` page).
- No SemVer releases: don't bump `package.json` or add "Release version x" commits. Just keep the daily changelog entries and commit features normally.

## SvelteKit notes (Kit 3)

- Config lives in `vite.config.ts` inside `sveltekit({ ... })`; `svelte.config.js` no longer exists.
- `$app/environment` does not exist; import from `$app/env` (`browser`, `building`, `dev`) and `$app/state` (`page`, `navigating`, `updated`).
- `$env/static/*` and `$env/dynamic/*` are gone; declare variables in `src/env.ts` with `defineEnvVars` and import them from `$app/env/private` or `$app/env/public`.
- `navigating` is never `null` - it is an object of getters that return `null` while idle. Test `navigating.to`, not `if (navigating)`.
- Prerendered pages cannot access `page.url.searchParams` (the build fails with `url_search_unavailable_prerender`). Guard the initial read with `building`, not `browser`, so normal SSR keeps the params: `const params = building ? new URLSearchParams() : page.url.searchParams`.
- `goto(url, { replaceState: true })` is deprecated; use `{ replace: true }`.
- Prefer client-side `goto` for internal links over `window.location.href`, which forces a full reload.

## Testing and builds

Practical hints:

- `bun run check` (svelte-check), `bun run test` (Vitest), `bun run build` (Vite + adapter) and `bun run ci` (all of them).
- Use `bun --smol run <script>` for memory-heavy runs (svelte-check, vite, tests) on smaller machines.
- Mock data without a database: `bun run dev:mock` serves the whole app from an in-memory Postgres (PGlite) seeded with `src/lib/mocks`. Signed-in pages can be opened with `DEV_AUTH=admin bun run dev:mock` (administrator) or `DEV_AUTH=user bun run dev:mock` (regular user); the fake viewer is only honoured in dev.
- Run one heavy job at a time (check, test, build) - don't run several suites in parallel.
- Leftover dev servers from aborted runs can break the next run - check and kill strays before retrying.
- Before pushing: `bun run check`, `bun lint`, `bun run test`, and a `bun run build`.

## Browser previews

When a change needs visual verification, use the in-app preview tools (Code Mode `t3-code-*` tools), not Playwright or another browser automation library.

1. Start the dev server in the background: `bun --smol run dev` from the repo root. The dev port is
   `3021` in `vite.config.ts` (`http://localhost:3021/`); a CLI `--port` still overrides it.
2. Open a preview tab: `preview_open({ url: "http://localhost:3021/", open: true, reuseExistingTab: false })` (or `target: { kind: "environment-port", port: 3021 }`). Keep the returned `tabId`.
3. After navigation or actions settle, snapshot: `preview_snapshot({ tabId, includeImage: true, save: true })` for a screenshot (save returns a file path). Use `includeImage: false` when only DOM/text/accessibility data is needed.
4. Interact with `preview_act` (click/type/press/scroll) using `aria-ref` locators from the snapshot; re-snapshot after refs expire (navigation or a new snapshot).
5. Close the tab you opened when done with `t3_preview_close({ tabId })`, and stop the dev server.

For quick non-visual checks, `curl -s -o /dev/null -w "%{http_code}" http://localhost:3021/` is enough; use the browser preview for rendered UI and animation checks.

Every UI change gets a visual check before it is pushed, across viewports, not just the default one:

- Sweep at least a narrow phone (320-360 px wide, portrait), a phone in landscape, a tablet (768 px) and a desktop (1280 px) with `preview_resize` (`mode: "freeform"` takes an explicit width and height).
- At each size check `document.documentElement.scrollWidth - innerWidth`: it must be 0 on every page you touched, or horizontal layout is broken.
- Measure instead of guessing: read element boxes, computed styles and text with `preview_evaluate`, and hide or restyle candidates live in the page to pin a culprit down before editing source.
- Common culprits seen here: `auto` grid tracks growing to max-content (force `minmax(0, 1fr)`), `fieldset`'s default `min-width: min-content`, absolutely positioned `sr-only` inputs escaping a scroll container (make the pill `relative`), and flex items missing `min-w-0`.
- Also check an empty/error state and the page at both ends of its content (few and many rows) where the page has lists.
- Report what was measured (viewport, overflow, key boxes), not just "looks fine".
