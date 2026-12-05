# Web Pages Layer Plan

**Goal:** the structure review of `apps/web` is applied: a `pages` layer, `App` at the root of `app`,
the i18n helpers in `shared/i18n/utils/`, `LocalStorage` as one class, and `API_URL` without a default.

**Spec:** none: behavior does not change, the existing tests pin it. Branch `my-441-pages-layer`,
issue MY-441. Author decisions (2026-12-05): a separate `src/pages` layer, `App` at the root of the
`app` layer, `API_URL` with no default.

## Design

- **`src/pages/`** with the alias `@pages/*` (tsconfig `paths`; Vite and Vitest read it from there).
  Imports point `app` → `pages` → `features` → `shared`. It holds `OverviewPage`, `NotFoundPage`,
  `LoginPage` and `RegisterPage`, a unit folder each, with one index. The two auth pages leave
  `features/auth`; they are built from `AuthCard`, `LoginForm` and `RegisterForm`, which the barrel of
  `features/auth` now exports instead of the pages. `app/routes` imports the pages from `@pages`.
- **`src/app/app.tsx`** and its test sit next to `providers.tsx` and `router.ts`; the `app/app/`
  folder goes. `main.tsx` keeps importing `@app/app`.
- **`shared/i18n/utils/`** holds `detect-language`, `find-language`, `get-current-language` and
  `read-stored-language`, with an index that exports what the rest of i18n uses.
- **`LocalStorage`:** one class in `shared/utils/local-storage/`, not exported; the one exported
  instance is `storage`. `read(key, schema)` returns the value that passes the zod schema or `null`
  (nothing stored, invalid value, storage throws); `write(key, value)` and `remove(key)` swallow a
  throwing storage. The four functions and their folders go; every caller uses `storage`. The Zustand
  theme store reads its raw string with a `z.string()` schema.
- **`vite.config.ts`:** `vite` is imported first, then the other packages. `API_PROXY_TARGET` becomes
  `API_URL`, read from `apps/web/.env` or the shell, with no default: without it the dev server has no
  `/api` proxy, and a build does not need it. `.env.sample` and the README say so.
- **Docs:** `ai/rules/architecture.md` (web layers), `react.md` (pages), `style.md` (the import order
  puts a framework or tool package first in its group; the stored-data rule names `storage`), the map
  (layers, i18n utils, env, aliases; shortened to stay under its limits), the README.

## Tests first

- `LocalStorage` (`local-storage.test.ts`): the instance does not exist yet, so the test is red.
  `read` returns a value that matches the schema, `null` when nothing is stored, `null` for a value
  the schema rejects and `null` when the storage throws; `write` stores and survives a throwing
  storage; `remove` deletes and survives a throwing storage.
- Moves keep their tests: page, `App` and i18n tests move next to their code and stay green.

## Steps

1. Plan (this commit).
2. `LocalStorage` class with its test, callers moved to it, the four functions removed.
3. `shared/i18n/utils/`.
4. `src/pages` and the `@pages` alias; `App` to the root of `app`.
5. `vite.config.ts`, `API_URL`, `.env.sample`.
6. Docs.

## Verification

The `AGENTS.md` checks. In the browser, against an own API on its own port and its own throwaway
database: the overview, the not-found page, login and registration, the language and the theme kept
after a reload (they go through `storage`), desktop and 390 px, keyboard and mouse, both themes; and
`pnpm dev` without `API_URL` proxies nothing.
