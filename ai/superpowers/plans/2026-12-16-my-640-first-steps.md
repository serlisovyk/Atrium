# First steps in a new workspace

**Goal:** MY-640. The «Перші кроки» card on the overview page and the sample-project button. The
behavior is in `specs/2026-12-16-my-640-first-steps.md`.

**Decisions:** none new. It follows `queries-layer-and-api-query-keys`,
`tanstack-query-for-server-state` and `own-components-and-css-modules`; the new key is a choice of
the person, so `ai/rules/security/` gets one more key in its list, not an exception.

## Author's answers (issue, 2026-12-16)

1. Three steps ticked by data: a project, a task, an invite (another member or a pending invite). No
   «drag a task» step. The data comes from queries the web already has, and the task step from a
   `taskCount` on the projects list (author's decision after review: no query that loads the task
   lists of every project).
2. «Приховати» is a flag under `atrium.onboarding.<userId>.<workspaceId>` through
   `shared/utils/local-storage`, removed on sign-out like the other per-user keys; a line on the
   privacy page and in the security rule.
3. The card hides itself when all steps are done.
4. «Створити приклад проєкту» for `owner` and `admin` calls the MY-639 endpoint and opens the board
   of the sample; `409 SAMPLE_KEYS_EXHAUSTED` gets a clear message.
5. Built from `Card` and `Button` of `@atrium/ui`, no new shared component; the CSS budget is not
   raised.

## Design

- **`shared/first-steps`** (like `shared/recent-tasks`: `closeSession` of `features/auth` clears it,
  and `shared` is where `auth` and `onboarding` both may import): `FIRST_STEPS_KEY_PREFIX`, the zod
  schema of the stored flag, `getFirstStepsKey`, `readFirstStepsHidden`, `hideFirstSteps`,
  `removeAllFirstSteps`.
- **`features/onboarding`** (`FirstSteps`, the only export): `FirstSteps` gates by role and by the
  hidden flag (`useFirstStepsHidden`: state seeded from storage, `hide` writes it) and only then
  mounts `FirstStepsCard`, so a guest or a person who hid the card causes no request.
  `useFirstSteps` reads the four queries and returns the steps (`id`, `isDone`, link) or `undefined`
  while loading, on a failure and when all are done. `FirstStepItem` renders one step.
- **Data, from queries that exist:** `useProjectsQuery` (projects feature; each project has
  `taskCount`, the task step is `projects.some(({ taskCount }) => taskCount > 0)`),
  `useMembersQuery` (members) and `useInvitesQuery` (invites; open to the editor roles). Each is
  exported from its feature's `index`.
- **API:** `projectListItemSchema` (`projectSchema` plus `taskCount`) in `packages/shared`, used by
  `projectsResponseSchema` only; `PROJECT_LIST_SELECT` adds
  `_count: { select: { tasks: { where: { deletedAt: null } } } }` to `PROJECT_SELECT`, read by
  `findVisible`; `toProjectListItem` builds the item. The other project answers keep
  `projectSchema`.
- **Sample project:** `projectsService.createSample`, `useCreateSampleProjectMutation` (invalidates
  the projects list), `useCreateSampleProject` (navigates to the board, shows the toast on a
  failure, picks the message by the error code), `CreateSampleProjectButton` (owner and admin only,
  like `CreateProjectButton`), all in `features/projects`.
- **Styles:** one small module for the card's list; the rest is `Card`, `Button` and text links
  styled by the reset. `pnpm size` decides: a failure is a question to the author, not a raised
  budget.
- **Sign-out:** `closeSession` calls `removeAllFirstSteps` next to `removeAllRecentTasks`.
- **Texts:** `onboarding.*` and `projects.sample.*` in both locales. The privacy page gets the key's
  line in both languages (`PRIVACY_UPDATED_AT` is already today's date).

## Steps (each is a commit)

1. `docs:` this plan and the spec.
2. `feat:` `shared/first-steps` and the sign-out clean-up, with the privacy line (its test names
   every key).
3. `feat:` the sample project in `features/projects`: service, mutation, hook, button, texts, with
   their specs.
4. `feat:` `taskCount` on the projects list: the schema, the repository count, the Swagger text, the
   API tests.
5. `feat:` `features/onboarding` and its place on the overview page, texts, with the component spec.
6. `docs:` README, the maps, the security rule, the index lines.

## Tests (written first, seen red)

- `shared/first-steps`: the key per user and workspace, read and write, a broken value, the removal
  of every key; `closeSession` removes them.
- `projectsService.createSample` (path, method, answer); `CreateSampleProjectButton`: only `owner`
  and `admin`, a click opens the board of the sample, `409 SAMPLE_KEYS_EXHAUSTED` and another
  failure each show their toast and stay on the page.
- The projects list: `taskCount` per project without the trashed tasks and without another
  workspace's tasks (e2e on the fake Prisma, integration on PostgreSQL); the schema accepts a count
  and rejects a missing, negative or fractional one.
- `FirstSteps` over `renderRoute` on the overview: an empty workspace shows the card with three open
  steps; a project ticks the first; a project with `taskCount > 0` (not only the first) the second,
  none asks for a task list; another member or an invite the third; all done shows no card; a
  `guest` sees none; a `member` has no sample button; «Приховати» hides it, it stays hidden after a
  re-render from storage and asks for no data; each step links to its place; nothing shows while
  loading or after a failure.

## Verification

- The checks of `AGENTS.md`; `pnpm size` after the build.
- By hand against a throwaway API (own ports and containers): a new account and workspace, the card,
  each step done in turn, the sample button as owner and as member, the hide and a reload, desktop
  and 390 px, keyboard and mouse, light and dark.
