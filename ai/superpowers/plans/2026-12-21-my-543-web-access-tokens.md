# Web: access tokens page

**Goal:** MY-543. The page `/account/access-tokens`. Spec: `2026-12-21-my-543-web-access-tokens.md`.
API: MY-542 (on `main`). Decision: `2026-12-21-personal-access-tokens`.

## The author's answers (2026-12-21, final)

- A separate page `account/access-tokens` next to the security page, linked from the account
  navigation.
- The connection guide shows now, with the address `/api/v1/mcp` built from the API base URL; the
  endpoint arrives with MY-544, and «a revoked token answers `401` on MCP» is checked there. Here a
  revoke is checked by the token's status in the list.
- «Custom date» is the app's date field; the token expires at the end of that day in local time,
  sent as ISO.
- No `as` (except `as const`) and no `@ts-expect-error` in the new code (MY-782 bans them in the
  repo).
- Editing scopes is out of scope.

## Design

- **`@atrium/ui`:** `CheckboxGrid` (rows × columns of native checkboxes, `value: string[]` of cell
  ids `<row>:<column>`, every cell named «row: column»); showcase section in `/dev/ui`.
- **`shared/forms`:** two generic additions, both with specs. A field type `checkboxGrid` (the form
  field binds `CheckboxGrid`, adds the «select all» button and runs the field's `normalize` on
  change; `options` are the rows, `columns` the columns) and `visibleWhen: { name, value }` on a
  field (`FormFieldVisibility` watches the other field and renders nothing on a mismatch). The rule
  "a new field type is a new case in `FormField`" is followed; the domain stays in the feature.
- **`features/access-tokens`** (sample: `features/saved` for the list and the paging,
  `features/invites` for the dialog that shows a secret once):
  - `access-tokens-service`: `list(query)`, `create(request)`, `revoke(id)`;
    `API_ROUTES.ACCESS_TOKENS`, `accessToken(id)`; `API_QUERY_KEYS.ACCESS_TOKENS`;
    `ROUTES.ACCOUNT_ACCESS_TOKENS`.
  - `queries`: `useAccessTokensQuery` (infinite, 50 a page, like `useSavedQuery`),
    `useCreateAccessTokenMutation` (keeps the answer in the mutation state, so the secret lives only
    in the dialog content that is unmounted on close), `useRevokeAccessTokenMutation`; both
    invalidate the list.
  - `schemas`: the form schema (name and scopes from the shared request schema, `expiry`,
    `expiresOn`; a `superRefine` requires the date for «custom» and rejects a past day).
  - `utils`: `normalizeScopes` (write adds read), `toAccessTokenRequest(values, now)` (presets, end
    of the local day), `getAccessTokenStatus(token, now)`, `buildMcpUrl`, `buildMcpConfig`, each
    with a spec.
  - `constants`: the field array, defaults, expiry options, the areas and columns,
    `ACCESS_TOKENS_PAGE_SIZE`.
  - `components`: `AccessTokensScreen` (pending, error, empty, filled, show more), `AccessTokenRow`,
    `AccessTokenRowSkeleton`, `CreateAccessTokenControl` (button + dialog),
    `CreateAccessTokenDialogContent` (form or `AccessTokenSecret`; the control remounts it with a
    new `key` on every close), `RevokeAccessTokenControl` (`ConfirmDialog`), `ConnectionGuide`.
  - `testing`: `stubAccessTokensApi`, fixtures.
- **Page and route:** `pages/account-access-tokens-page`, route file
  `_account/account/access-tokens.tsx`, `ACCOUNT_LINKS` entry (icon `KeyRound`),
  `titles.accessTokens` and `shell.nav.accessTokens` in both locales, a row of
  `page-titles.spec.tsx`. The texts are the group `accessTokens` in
  `locales/{uk,en}/access-tokens.ts`.
- `API_BASE_URL` becomes a named constant of `shared/api` (the axios config uses it, the guide
  builds the address from it).

## Steps

1. `docs:` this spec and plan, with the two README indexes.
2. `feat:` `CheckboxGrid` in `@atrium/ui`: spec first, code, showcase.
3. `feat:` the `checkboxGrid` field type and `visibleWhen` in `shared/forms`: specs first, code.
4. `feat:` the service, paths, keys, schema and utils: specs first, code.
5. `feat:` the queries, the components, the page, the route, the link, the texts: specs first (list
   states, create form, secret once, revoke), code.
6. `docs:` the map (`ai/map/web/features/account.md`, folders if needed), the web README, the help
   check.

## Verification

- `pnpm verify` last, once. Between commits the touched package only.
- Own stack (API on 3543, Postgres 15543, Redis 16543, web on `127.0.0.1:5543`): create a token with
  each expiry option, see the secret once and copy it, close and confirm it is gone, revoke with the
  confirmation and see the row grey, the empty, loading and error states, paging (more than 50
  tokens), desktop and 390 px, keyboard and mouse, both schemes.
