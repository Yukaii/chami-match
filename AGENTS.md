# AGENTS.md

Chami Match is a color-perception training game: a Vue 3 SPA (deployed to
GitHub Pages at color.yukai.dev) plus an optional Hono "challenge" API on
Cloudflare Workers (`server/`, deployed at color-api.yukai.dev).

## Toolchain

Bun is the package manager, script runner and test runner. Do not use
npm/pnpm/yarn or create their lockfiles; `bun.lock` is the only lockfile.

- Root (frontend): Vite 8 (Rolldown), Vue 3.5, Pinia, vue-router 5,
  vue-i18n 11, Tailwind CSS 4 (`@tailwindcss/vite`, no `tailwind.config`).
- `server/`: separate package with its own `bun.lock`. Hono + Zod 4 on
  Workers, TypeScript 7 for typechecking, `bun test` for tests.
- Lint: oxlint (`.oxlintrc.json`). Format: oxfmt (`.oxfmtrc.json`).
  There is no ESLint, Prettier or Biome; don't add them back.

## Commands

```sh
bun install && bun install --cwd server   # two packages, two installs
bun run dev                               # frontend on :5173
bun run --cwd server dev                  # API via wrangler on :8787

bun run check        # what CI runs; run before declaring work done
bun run lint:fix     # oxlint --fix
bun run format       # oxfmt (writes)
bun run --cwd server test
bun run --cwd server typecheck
```

`bun run check` = oxlint, oxfmt --check, vite build, server typecheck, server
tests. The frontend has no unit tests; verify UI changes by running the app.

## Architecture (the parts that aren't obvious from file names)

- `src/stores/game.js` is the single Pinia store and the app's center of
  gravity. Persistent fields use VueUse `useStorage` (localStorage keys
  `sessions`, `preferences`, `history`, `deviceId`, `challengeServerUrl`, ...).
  Renaming a key silently drops existing users' data.
- Game modes use a strategy pattern: `src/stores/modes/*Mode.js` extend
  `BaseMode` and are created by `createGameMode(type)` in
  `src/stores/modes/index.js`. Base hook methods intentionally ignore their
  parameters (lint is configured with `args: "none"` for that reason).
  Adding a mode = mode class + factory case + screen component + route in
  `src/router.js` + entry in the store's `gameModes` + i18n keys.
- Components and Vue APIs are auto-imported (`unplugin-vue-components`,
  `unplugin-auto-import`), so `ref`, `computed`, `useHead`, `useSeoMeta` and
  components under `src/components/` often have no import line. The
  generated `auto-imports.d.ts` / `components.d.ts` are gitignored.
- Head/SEO tags: `useSeoMeta` in `App.vue` with getter functions for
  reactivity. unhead v2+ composables must be called in setup, never inside
  a watcher or callback. `createHead` comes from `@unhead/vue/client`.
- Analytics: `createGtag` from vue-gtag 3, configured in `src/main.js`.
- Production builds strip `console.*` and `debugger` via
  `build.rolldownOptions.output.minify.compress` in `vite.config.js`.
- Server storage: `server/store/` picks `KvStore` when the `CHALLENGE_KV`
  binding exists, otherwise `MemoryStore` (used by tests and local dev).
  With Zod 4, use `error.issues` and `z.flattenError(error)`; `.errors`
  and `.flatten()` are gone or deprecated.

## Conventions

- i18n: every user-facing string goes through `$t()` / `t()`. Add new keys to
  all three files in `src/internationalization/languages/` (`en`, `zh-TW`,
  `ja`). `zh-TW` is the fallback locale.
- Formatting is 2 spaces, double quotes, semicolons, 80 columns, trailing
  commas. Let oxfmt decide; don't hand-format.
- Frontend code is plain JavaScript with `<script setup>` SFCs; the server is
  TypeScript. Don't convert between the two unprompted.
- Env vars: `VITE_BASE_URL`, `VITE_API_BASE_URL`, `VITE_GA_MEASUREMENT_ID`
  (see `.env.production`). Put local overrides in `.env.local` (gitignored).

## Known issues

- Opening `/game` directly (cold load or refresh) with no in-memory round
  crashes in `ColorBlock.vue` because `store.randomColor` is undefined.
  Entering via the welcome screen's Start button works. This predates the
  2026 dependency refresh.

## Deploy

Everything deploys from `.github/workflows/ci.yml`, and only after the `check`
job passes. Both apps are Cloudflare Workers, deployed with wrangler using the
`CLOUDFLARE_API_TOKEN` repo secret.

- Frontend: the `chami-match` Worker, assets-only (`wrangler.jsonc` at the
  repo root, SPA fallback on). Push to `main` deploys to color.yukai.dev.
  The custom domain is attached in Cloudflare, not in `wrangler.jsonc`.
- PR previews: every same-repo PR gets a Workers Preview named `pr-<N>`. The
  URL is posted as a PR comment, and `preview-cleanup.yml` deletes the
  preview when the PR closes.
- API: the `chami-match-game-server` Worker (`server/wrangler.toml`) deploys
  from `main` only when `server/**` changed (or on manual dispatch).
- Builds bake in `.env.production`, so previews talk to the production API.
