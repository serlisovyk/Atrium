# Feature testing folders Plan

**Goal:** `src/shared/testing` keeps only generic helpers; the stubs and fixtures of a feature move
to `features/<name>/testing/`, so `shared` stops knowing about features (`ai/rules/architecture.md`:
the dependency goes only one way).

**Spec:** none: a pure move, the specs run unchanged (443 tests in 71 files on `main`). Branch
`my-454-web-feature-testing`, issue MY-454. The stubs and the tests are not rewritten.

## Who imports what

`@features/*` resolves through the tsconfig path `./src/features/*` (Vitest:
`resolve.tsconfigPaths`), so `@features/<name>/testing` works with no config change.
`vitest.config.ts` already excludes `src/**/testing/**` from coverage; ESLint has no rule about
testing folders. Production barrels (`features/<name>/index.ts`) never export `testing/`: the alias
path is a separate entry, imported only by specs and by `app/testing/render-route.tsx`. `shared/`
imports nothing from `@features/*` today.

| File                                                                                                                                                                                                        | Imports (inside the folder)                                                  | Importers outside                                                                       | Home                          |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------- |
| `render-with-providers`, `render-with-router`, `render-hook-with-query`, `stub-fetch`, `stub-fetch-handler`, `fill-field`, `stub-match-media`, `error-response`, `count-requests`, `install-request-origin` | none of the feature files                                                    | generic                                                                                 | stay in `shared/testing`      |
| `auth-response.fixture`                                                                                                                                                                                     | none                                                                         | auth, account, preferences (specs); `app` (2); `shared/api` (2 specs); `member.fixture` | `features/auth/testing`       |
| `member.fixture`                                                                                                                                                                                            | `auth-response.fixture`                                                      | members (2), invites (1), `app` router spec, pages (2)                                  | `features/members/testing`    |
| `workspace.fixture`                                                                                                                                                                                         | none                                                                         | workspaces (3), members (2), invites (2), `app` (2), pages (4)                          | `features/workspaces/testing` |
| `answer-workspaces`                                                                                                                                                                                         | `error-response`                                                             | `app` (2), `no-workspace-page` spec; `stub-members-api`, `stub-workspaces-api`          | `features/workspaces/testing` |
| `stub-workspaces-api`                                                                                                                                                                                       | `answer-workspaces`, `workspace.fixture`                                     | `base-layout` spec, `workspace-switcher` spec                                           | `features/workspaces/testing` |
| `stub-workspace-settings-api`                                                                                                                                                                               | `member.fixture`, `workspace.fixture`                                        | `settings-page` spec only                                                               | `features/workspaces/testing` |
| `invite.fixture`                                                                                                                                                                                            | `member.fixture`                                                             | invites (4 specs)                                                                       | `features/invites/testing`    |
| `answer-invites`                                                                                                                                                                                            | `invite.fixture`, `member.fixture`                                           | `stub-members-api` only                                                                 | `features/invites/testing`    |
| `stub-members-api`                                                                                                                                                                                          | `answer-invites`, `answer-workspaces`, `member.fixture`, `workspace.fixture` | invites (2 specs), `members-page`, `overview-page` specs                                | see decision 1                |

Dependency order of the feature folders: `auth` <- `members` <- `workspaces` <- `invites`. A folder
imports another through `@features/<name>/testing`, never a file inside it
(`ai/rules/architecture.md`).

## Decisions to take (recommendation first)

1. **`stub-members-api`** answers the members, invites and workspaces endpoints at once (the members
   page and the invite UI need all three). It cannot sit in `members/testing`: it needs
   `answer-invites`, and `invite.fixture` / `answer-invites` need `member.fixture`, so `members` <->
   `invites` would be a cycle (and `MEMBERS[0]` is read at module load).
   - **Recommended:** `features/invites/testing/stub-members-api.ts`, content unchanged. `invites`
     is the top of the chain and two of its four importers are its own specs; the name stays, so no
     rewrite.
   - Alternative: keep it in `shared/testing` (breaks "no file named after a feature", `shared`
     keeps importing three features).
   - Alternative: split it into a members-only stub and an invites layer on top: removes the oddity
     but rewrites the stub, out of scope.
2. **Stubs used by pages, `app/` or several features** (`stub-members-api`, `stub-workspaces-api`,
   `stub-workspace-settings-api`, `answer-workspaces`, every fixture).
   - **Recommended:** they move to their feature's `testing/` and are exported through
     `features/<name>/testing/index.ts`; pages, `app/` and other features import
     `@features/<name>/testing`. Only what is imported from outside the folder is exported
     (`stubWorkspaceSettingsApi` etc.; a name used only inside the folder is not).
   - Alternative: pages' and `app/`'s stubs stay in `shared/testing`: it then keeps importing
     features, the very thing the issue removes.
3. **`auth-response.fixture` in `shared/api` specs** (`axios.instance.spec`,
   `refresh-access-token.spec`) would import `@features/auth/testing`: a `shared` spec depending on
   a feature, test-only.
   - **Recommended:** accept it and say in `testing.md` that testing folders are test-only and a
     spec may import any feature's `testing/` (production code never does). `AUTH_RESPONSE` is the
     auth feature's own contract (`AuthResponse`).
   - Alternative: leave a generic copy for `shared/api` in `shared/testing` (a second fixture, not a
     move).

## Author decisions (2026-12-06, final)

All three recommended options: `stub-members-api` moves unchanged to `features/invites/testing/`;
the stubs used by pages, `app/` and other features move to their feature's `testing/` and are
exported through its `index.ts`; `AUTH_RESPONSE` moves to `features/auth/testing` and the two
`shared/api` specs import it from there. `testing.md` states that `testing/` folders are test-only
and a spec of any layer may import any feature's `testing/`. Inside its own feature a spec imports
`testing/` relatively.

## Commits

One commit per feature folder, each a `git mv` plus the import updates in every importer
(`git diff -M` shows renames): `auth`, `members`, `workspaces`, `invites`; then the docs.

## Docs

- `ai/rules/testing.md`: where a feature's stubs and fixtures live (`features/<name>/testing/`,
  exported through `@features/<name>/testing`, never from the feature's production `index.ts`), and
  that `shared/testing` is generic only.
- `ai/map.md`: the `shared/testing` row; the `testing/` folders of the features (a line paid for by
  shortening another: the file is at the 12288-byte limit).

## Verification

Test count before and after is 443 in 71 files; `shared/testing` has no file named after a feature;
the six checks of `AGENTS.md`.
