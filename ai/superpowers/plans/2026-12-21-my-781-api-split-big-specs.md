# API tests: split the specs over 400 lines, one home per module, a lint ceiling

**Goal:** MY-781. `ai/rules/testing/tdd-and-kinds.md` says a file in `apps/api/tests` stays within
about 400 lines, and nothing enforces it: 19 specs are longer (411 to 643 lines), and several specs
of a module lie next to the folder of that module. The long specs are split by scenario, the lone
specs go into their module's folder, and `max-lines` makes a new long spec a `pnpm lint` error.
Behavior unchanged.

## Counts before

| Suite                                              | Test Files | Tests |
| -------------------------------------------------- | ---------- | ----- |
| `pnpm --filter @atrium/api test` (unit, e2e)       | 255        | 3191  |
| `pnpm --filter @atrium/api test:integration` (all) | 78         | 712   |

`Tests` must stay exactly the same after; only `Test Files` grows, by the new parts.

## Author's answers (2026-12-21), final

- `max-lines` only for `apps/api/tests/**`, threshold 400. Services in `src` over 300 lines and a
  rule for `src` are MY-806.
- Every spec over 400 lines on `main` is split by endpoint or scenario into a folder of its feature;
  a lone spec next to a folder of its module moves into that folder.
- The agent decides in the plan how lines are counted and how each spec is split.

## Decisions

- **Counting:** ESLint `max-lines` as it counts by default (blank lines and comments included,
  `max: 400`), the same number `wc -l` prints: the rule text says "a file", not "code lines", and it
  is what a reader scrolls. 400 itself passes, 401 fails.
- **The rule:** one config block `files: ['apps/api/tests/**/*.ts']` with `max-lines`, next to the
  block that already holds the API test syntax rules. No spec is exempt.
- **A split follows the `describe` blocks** (one endpoint, or one scenario: fields, access, guest,
  limits). A part keeps the title of its `describe`; where a `describe` held nested ones, each part
  wraps its nested blocks in the same outer title, so the report reads as before. A part is named by
  what it covers, in the folder of the feature: `e2e/tracker/tasks/update/fields.e2e.spec.ts`.
- **Lifecycle stays in the spec** (`let app`, `beforeAll`, `afterAll`, `beforeEach`): it is what a
  spec declares about its own app. **A helper two parts use goes to
  `tests/support/domain/<feature>.ts`**, no copy: a function takes `api` as its first argument
  (`updateTask(api, userId, body)`); several helpers that share the state of an integration spec
  (the app, the sockets, the queue prefix) are one factory with getters, the way
  `createIntegrationHelpers(() => api, () => prisma, EMAIL_DOMAIN)` already is.
- **A helper only one part uses stays in that part**, under a name that says what it does.
- **Lone specs:** the tests of a module sit in the folder named after the module folder of
  `src/modules` (`tracker/labels`, `workspaces/members`, `identity/sessions`, `platform/realtime`),
  in all three tiers. Files for the whole app (`unit/*.utils.spec.ts` of `common` and `shared`,
  `e2e/logging`, the `redis*` and `prisma` integration specs) stay where they are: there is no
  module folder to move them into. `git mv` keeps the history; a moved spec's `../../support` import
  becomes `@tests/support`.
- **No new test, no removed one:** the `Tests` of both suites before and after are compared (table
  above).

## Steps

1. Plan (this commit).
2. The specs over 400 lines, one commit per tier (e2e tracker, e2e identity and workspaces,
   integration, unit), each commit keeps lint, typecheck and its tests green.
3. The lone specs into their module folders (one commit; moves only, plus the import fixes).
4. `max-lines` in `eslint.config.js` for `apps/api/tests/**`; the rule in `ai/rules/testing/` and
   the map of the tests updated (the `docs:` commit).
5. Self-review, one `pnpm verify`, the full integration suite on `atrium-pg-781` /
   `atrium-redis-781`.
