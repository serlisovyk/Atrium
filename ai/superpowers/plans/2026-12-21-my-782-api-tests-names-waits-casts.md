# API tests: names, `describe` labels, waiting on state, no casts

**Goal:** MY-782. The API tests break rules that review caught by hand: one-letter and participle
names, `describe` labels of three kinds, fixed pauses, a race in a wait, 149 casts and 5
`@ts-expect-error`. They are fixed, and ESLint rejects each of them from now on, in the tests and
(casts, `ts-` comments) in `apps/web` and `packages` too. Behavior unchanged: the number of tests
stays.

## Counts before (main `bb1827bc9`)

| Suite                                              | Test Files | Tests |
| -------------------------------------------------- | ---------- | ----- |
| `pnpm --filter @atrium/api test` (unit, e2e)       | 273        | 3251  |
| `pnpm --filter @atrium/web test`                   | 412        | 3567  |
| `pnpm --filter @atrium/api test:integration` (all) | 90         | 730   |

`Tests` must stay exactly the same after; `Test Files` may grow only by a split.

| What                                                                                 | Before                                                                                                          |
| ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| casts (`consistent-type-assertions` `never`), `apps/api/tests`                       | 137 (`apps/api/src` and `packages`: 0)                                                                          |
| casts, `apps/web/src`                                                                | 12                                                                                                              |
| `@ts-expect-error` (`apps/api/tests`)                                                | 5 in 2 files (the task counted 5 as well)                                                                       |
| comments in `apps/api/tests`                                                         | 5 blocks in 4 files, plus the 5 `@ts-expect-error` lines                                                        |
| `id-denylist` hits (`as`, `h`, `stored`, `found`)                                    | `h` 174, `stored` 104, `found` 32, `as` 14 (in 54 files)                                                        |
| `id-length` < 2                                                                      | `h` 12, `r` 2, `n` 2                                                                                            |
| participle names the task lists (`const created`, `seeded`, `removed`, `archived` …) | created 41, seeded 43, removed 29, archived 22, updated 13, closed 14, moved 11, deleted 9, live 6, on 2, off 1 |
| fixed pauses in specs (`setTimeout` / `sleep`)                                       | 9 in 8 spec files, 3 more in `support/` helpers                                                                 |
| `describe` labels (top level), e2e                                                   | 118 route with `/api/v1`, 2 route without it, 7 identifier, 99 phrase                                           |
| `describe` labels, integration                                                       | 14 route, 3 route without `/api/v1`, 8 identifier, 102 phrase                                                   |
| `describe` labels, unit                                                              | 191 identifier, 17 phrase                                                                                       |

## Author's answers, final

2026-12-21: one task, one agent; commits by kind, the ESLint rules in one `build:` commit at the
end; `setTimeout` and `sleep` in specs are banned by `no-restricted-syntax`, `vi.useFakeTimers`
stays allowed; MY-782 merges last in the stage, after MY-806 (a rebase on `main` first: conflicts in
four service specs and in `eslint.config.js`).
2026-12-20: casts are banned by ESLint (`consistent-type-assertions` with `assertionStyle: 'never'`,
`ban-ts-comment`) in `apps/api`, `apps/web`, `packages`; a cast becomes a zod parse, a narrowing, a
typed factory or a real object with `spyOn`; a type test is `expectTypeOf(...).not.toExtend`; **no
`eslint-disable` and no per-line exception**; an unavoidable cast is a question to the author, in
the plan.

## Decisions

- **Names.** Whole words (`ai/rules/style/general.md`): `h` → `harness` (the realtime one), `as`
  → `actor` (both the helper and the parameter `as: Session`), `r` / `n` named for what they hold,
  `stored` / `found` → `stored<Thing>` / `<Thing>` after what the line reads (`storedUser`,
  `storedAuditEvents`, `matchingComment`). A response variable that was a participle
  (`const removed = await api.delete(…)`) is `<verb>Response` (`removeResponse`); a value is its
  noun (`seeded = seedTaskProject()` → `taskProject`). Renames go through the TypeScript language
  service (one scope-aware pass over `apps/api/tests`), never a text replace; a name that stays a
  participle is only one that is also a library word. ESLint enforces `id-length` (min 2, `_`
  allowed) and `id-denylist` `as`, `h`, `stored`, `found` in `apps/api/tests`; the other participles
  are a review matter (the denylist cannot tell `created` the variable from `created` the property
  of a response).
- **`describe` labels.** One shape per kind, written in `ai/rules/testing/structure-and-mocking.md`:
  - e2e: the route, `METHOD /api/v1/<path>` as `API_ROUTES` spells it, no `...`; a scenario of the
    route follows after one space (`over the limit`, `with filters`). A spec over several routes of
    one concern (the bus events of a module, an OpenAPI document, the audit log, the guards, `CORS`)
    keeps a noun-phrase label of that concern: they are the only non-route labels left, listed in
    the report.
  - integration: the route or the scenario and where it runs, `<route or scenario> on PostgreSQL`; a
    spec of sockets, the queue or Redis says it by its own subject (`project presence`,
    `… through the queue and the worker`); a service spec `Class.method on PostgreSQL`.
  - unit: the name of the function or class under test (`validateEnv`, `RealtimeGateway`), then
    `, <what part>`. Only the text changes; the nesting of `describe` blocks stays.
- **Fixed pauses → waiting on state.**
  - `SETTLE_MS` of the notification specs (`stayAt`, `settle`): wait until the queue of the spec
    holds no waiting, active or delayed job (`getJobCounts` of the BullMQ queue under its test
    prefix), then read. One helper in `support/domain/notification-events.ts`; the two specs that
    keep their own copy take it from there.
  - `handshake-and-expiry` (1500 ms, «a token that is still valid»): connect the valid and an
    expiring socket; wait until the expiring one is closed by the server (the state), then the valid
    one is still connected.
  - `presence` (`DISCONNECT_DELAY_MS + 500`): a second person leaves at the same moment; the wait
    ends when that person's leave list arrives, after the delay has run, and the first person was
    never absent from a list.
  - `revoke` (`SILENCE_MS`): wait until the rooms of both sockets are empty on the server
    (`roomsOf`), not for time.
  - `trash` (5 ms between two deletes, to order `deletedAt`): the second delete is made once
    `vi.waitFor` sees the clock pass the first one's `deletedAt`, instead of a pause.
  - `redis-io.adapter` (`OBSERVATION_MS`): wait (`vi.waitFor`) until the adapter has logged the
    failures it observes (`Logger.warn` calls), then close; no timer.
  - `request-context` (`setTimeout(…, 0)` that carries the async context over a macrotask):
    `setImmediate`, the same hop of the event loop and not a pause; the ban is on `setTimeout` and
    `sleep`.
  - **An absence cannot be proven by a state**, so the helpers of `support/realtime`
    (`receivesNothing`, `isJoinRefused`, `SILENCE_MS`) keep their bounded observation window; they
    are support, not specs, and no spec calls a timer. Where a spec can send a sentinel (an event
    that must arrive), it does.
  - **`maintenance` cleanup-expired race:** `waitFor` waits for the final state of every table the
    test checks (refresh tokens, invites, reset links), not for the first one; the three
    expectations sit in one callback.
- **Casts.**
  - A response body is parsed with its zod schema from `@atrium/shared`, or narrowed (`in`,
    `typeof`, a guard that checks the shape).
  - `expect.any(String) as string` and `expect.arrayContaining(…) as unknown` lose the cast: the
    matchers return `any`.
  - A constructor given a partial service (`new X({ enqueue } as unknown as Queue)`) takes
    `createStub(Class)` from `support/fakes/create-stub.ts` and `vi.spyOn(stub, 'method')`:
    `Object.create(Class.prototype)` held as `unknown` and narrowed by `instanceof Class`, a real
    object of the class without running its constructor, no `any`, no cast. A bare `{ id } as Row`
    is a typed object literal or a small factory over the real row type.
  - `as unknown as MediaQueryList`, `as never` in the web: a typed fake of the browser API
    (`Object.assign` over a real object, or the fields of the interface); a `JSON.parse(x) as T` is
    `schema.parse(JSON.parse(x))`; a `closest('li') as HTMLElement` is `closest('li')` narrowed by
    `instanceof`.
  - `@ts-expect-error` of `new-notification.spec.ts` and `realtime.service.spec.ts` become
    `expectTypeOf(…)` (`not.toExtend` for a shape that must be refused; a private method is
    checked by `expectTypeOf<RealtimeService>().not.toHaveProperty`).
  - The 5 comments go (the durable «why» of `support/fakes/audit-log.ts` and the cleanup-expired
    one moves to the map of the tests if it is not obvious from the name).
  - `afterEach(() => { vi.restoreAllMocks() })` becomes the one-line form.
  - No cast is expected to be unavoidable; one that turns out to be is a question to the author,
    asked at once.
- **ESLint** (the last `build:` commit, after the code is clean, so each earlier commit passes
  lint):
  - `@typescript-eslint/consistent-type-assertions` `{ assertionStyle: 'never' }` and
    `ban-ts-comment` with `ts-expect-error`, `ts-ignore`, `ts-nocheck` all `true`, for `apps/api`,
    `apps/web`, `packages` (generated Prisma files stay ignored as now).
  - For `apps/api/tests`: `id-length` `{ min: 2, exceptions: ['_'] }`; `id-denylist` `h`, `stored`,
    `found` (`as` is a `no-restricted-syntax` selector instead, because the `ApiClient` method
    `api.as` is a kept name and `id-denylist` would flag the property too);
    `no-restricted-syntax` selectors on `CallExpression[callee.name=/^(setTimeout|sleep)$/]` and on
    `import … from 'node:timers/promises'` for `*.spec.ts` only, added to the existing list of
    that block, not a second block that would replace it.
- **Docs** (the `docs:` commit): `ai/rules/style/typescript.md` (the cast line says ESLint checks
  it), `ai/rules/style/general.md` (the name examples), `ai/rules/testing/structure-and-mocking.md`
  (`describe` by kind, no fixed pause, `createStub`), `ai/skills/self-review.md` point 12 (only
  comments are left to read for), the plans index.

## Steps

1. Plan (this commit).
2. `refactor:` names; one pass of the renamer, then `typecheck`, the unit and e2e project, `eslint`.
3. `refactor:` `describe` labels by kind (e2e, integration, unit: one commit each if the diff is
   large).
4. `refactor:` fixed pauses and the cleanup-expired wait, each with the spec run five times in a row
   on the real Postgres and Redis (`atrium-pg-782`, `atrium-redis-782`).
5. `refactor:` casts and `@ts-expect-error` of the API tests (the comments with them), then of the
   web.
6. `build:` the ESLint rules.
7. `docs:` rules, the skill, the plan index.
8. Self-review (`ai/skills/self-review.md`, the grep for comments, casts, ts-comments),
   `pnpm verify` once, the full integration suite twice on the final branch with the variables of
   CI, the counts main → branch.
