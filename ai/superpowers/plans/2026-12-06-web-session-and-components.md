# Web Session and Components Plan

**Goal:** `apps/web` gets a clearer layout: HTTP transport (`shared/api`) is split from the session
(`shared/session`), every component of a feature and of `shared/forms` sits in `components/`, and
the schemas of a feature are one file instead of a folder per schema.

**Spec:** none: behavior does not change, the existing tests pin it. Branch
`my-451-web-session-and-components`, issue MY-451. Author decisions (2026-12-05) are in the issue
and are final: `shared/session` is a new area, `api` → `session` is the only dependency,
`components/` everywhere in `shared/` areas and features, feature schemas as
`schemas/<name>.schemas.ts`. Query hooks, `*-query/` folders and `hooks/use-*-mutation/` are not
restructured (MY-452); only their import lines change where a moved name is imported.

## Moves

A pure move with `git mv`: a unit folder keeps its files and its index, so no test changes except
import paths. Folders are listed whole.

**`shared/session/` (new)**, from `shared/api/`:

| Old                                                     | New                                                                              |
| ------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `shared/api/auth-store/`                                | `shared/session/auth-store/`                                                     |
| `shared/api/hooks/use-access-token/`                    | `shared/session/hooks/use-access-token/` (+ `hooks/index.ts`)                    |
| `SESSION_QUERY_KEY` in `api/constants/api.constants.ts` | `shared/session/constants/session.constants.ts` (+ `index.ts`)                   |
| `shared/api/types/auth-state.types.ts`                  | `shared/session/types/auth-state.types.ts` (+ `index.ts`)                        |
| (new)                                                   | `shared/session/index.ts`: `useAuthStore`, `useAccessToken`, `SESSION_QUERY_KEY` |

`shared/api/hooks/` goes away. What stays in `shared/api`: `axios.d.ts`, `axios-instance/`,
`base-service/`, `refresh-access-token/`, `constants/` (`API_CONFIG`, `BEARER_PREFIX`), `schemas/`,
`types/` (`ParsedApiError`), `utils/parse-api-error/`; its `index.ts` drops the three session
exports. Inside `shared/api` the imports of the store become `@shared/session` (another area: an
alias). `shared/session` imports nothing from `shared/api`, so there is no cycle. Every
`useAuthStore`, `useAccessToken` and `SESSION_QUERY_KEY` import in the web app (features, specs,
`vitest.setup.ts`) moves from `@shared/api` to `@shared/session`.

**`shared/forms/components/`** (+ `components/index.tsx`; `shared/forms/index.ts` re-exports from
it):

`shared/forms/{form,form-error,form-field,submit-button}/` → `shared/forms/components/<same>/`

**Feature components**, `features/<name>/<unit>/` → `features/<name>/components/<unit>/`, plus
`features/<name>/components/index.tsx` exporting what code outside `components/` imports (the
feature `index` and, where it exists, hooks and utils); a component imports a sibling component by
its folder (`../login-form`). A feature's `index` re-exports from `./components`.

| Feature       | Units moved                                                                                                                                                                                                                                               |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `account`     | `password-form`, `password-section`, `profile-form`, `profile-section`                                                                                                                                                                                    |
| `auth`        | `auth-card`, `auth-provider`, `login-form`, `logout-all-confirm`, `logout-all-dialog`, `register-form`, `sessions-section`, `user-menu`                                                                                                                   |
| `invites`     | `invite-button`, `invite-dialog`, `invite-dialog-content`, `invite-item`, `invite-link`, `invite-list`, `invite-section`                                                                                                                                  |
| `members`     | `leave-workspace-button`, `member-actions`, `member-confirm-dialog`, `member-item`, `member-list`, `member-role-menu`, `members-overview`, `transfer-member-option`, `transfer-workspace-dialog`, `transfer-workspace-form`, `transfer-workspace-section` |
| `preferences` | `language-menu`, `menu-trigger`, `preferences-section`, `theme-menu`                                                                                                                                                                                      |
| `workspaces`  | `create-workspace-dialog`, `create-workspace-form`, `delete-workspace-dialog`, `delete-workspace-form`, `delete-workspace-section`, `update-workspace-form`, `workspace-details-section`, `workspace-summary`, `workspace-switcher`                       |

Not moved: services, `*-query/`, `hooks/`, `constants/`, `types/`, `utils/`, and the non-component
units `preferences/{apply-theme,set-language,theme-store}`. Relative imports that were one level up
(`../hooks`) become two (`../../hooks`), still within the rule.

**App layout**: see «Author answers» below.

**Feature schemas**, one file per feature, the test beside it, a `describe` per schema, test bodies
unchanged:

| Old                                                                      | New                                                                          |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| `account/schemas/{profile-schema,password-form-schema}/`                 | `account/schemas/account.schemas.ts` (`profileSchema`, `passwordFormSchema`) |
| `auth/schemas/login-search-schema/` (`.schema.ts`, `.schema.spec.ts`)    | `auth/schemas/auth.schemas.ts`, `auth.schemas.spec.ts`                       |
| `invites/schemas/invite-form-schema/`                                    | `invites/schemas/invites.schemas.ts`                                         |
| `preferences/schemas/{stored-text,stored-theme}.schema.ts` (loose files) | `preferences/schemas/preferences.schemas.ts`                                 |

Each `schemas/index.ts` re-exports from the new file. The schemas stay out of `shared/api/schemas`
and `shared/i18n/schemas` (single-schema area folders, not feature folders). No feature has enough
schemas to need a file per resource.

## Docs

- `ai/rules/architecture.md`: «Role folders» (a feature and a `shared/` area also keep
  `components/`), the units paragraph, «Web layers» (`shared/` lists `session`), the global-state
  line (the token is in `shared/session`).
- `ai/rules/style.md`: one line, an exception to the schema-in-its-own-folder rule for web features:
  one `schemas/<feature>.schemas.ts` with its spec. Only the web line: the `packages/shared`
  exception comes with MY-449.
- `ai/rules/react.md`: `BaseService` and `parseApiError` stay in `shared/api`; the store line points
  to `shared/session`.
- `ai/map.md`: the web table rows (`shared/api`, new `shared/session`, `shared/forms`, features with
  `components/`). The map is already 12403 bytes, over the 12288 limit: it is cut in this change
  (verbose rows shortened) and checked with `wc -c`.
- `ai/decisions/2026-12-06-session-area-and-components-folder.md` and its line in the index: why
  `api` and `session` are two areas with one dependency, why `components/` everywhere, why feature
  schemas are one file. The record `axios-instance-and-shared-refresh` says the store is in
  `shared/api`: the new record restates that point; the old record keeps its text and `accepted`
  status, as only one sentence changed place.

## Author answers (2026-12-06)

1. `preferences` schemas fold into `preferences/schemas/preferences.schemas.ts`; a spec, if any
   exists, goes beside it as `preferences.schemas.spec.ts`.
2. `app/layout/` follows the feature rule: its components move to
   `app/layout/components/<component>/` (`auth-layout`, `base-layout`, `header`, `plain-layout`,
   `sidebar`, `sidebar-link`, `sidebar-soon-item`, plus `components/index.tsx`); `hooks/` and
   `constants/` stay beside it, and `app/layout/index.tsx` re-exports from `./components`.
   `app/providers/` mixes no component folders with role folders, so it stays. `pages/` stays: it
   holds only components. `architecture.md` states the rule so that `app/layout` is covered.

## Tests and verification

No new behavior, so no new tests: the existing ones follow the moves. The web test count from Vitest
is recorded before and after and must be equal. Order of work: session split, forms components,
feature components, feature schemas, docs. After each step `pnpm typecheck` and
`pnpm --filter @atrium/web test` are green; at the end the `AGENTS.md` checks one by one.
`routeTree.gen.ts` line-ending-only changes are not committed. The browser check is done by the
orchestrator.
