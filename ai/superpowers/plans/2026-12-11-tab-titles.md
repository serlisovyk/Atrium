# Tab titles

**Goal:** MY-580: a title of the tab for every page, in `uk` and `en`, updated by a language switch.
Behavior: the spec of the same name. No change to `apps/api` or `packages/shared`.

The issue leaves «the exact set and order» to this plan: the table below is the proposal, the open
questions at the end are what the author confirms before any code.

## How it is built

- **`head` of each route** returns `{ meta: [{ title }] }`; `HeadContent` of
  `@tanstack/react-router` sits in the root route and renders the title of the deepest matched route
  (router `1.170.46`: `headContentUtils` takes the `meta` title of the last match that has one).
  `head` runs after the loaders of the match, also for a match that failed with an error or
  `notFound` (with `loaderData` undefined); the children of a failed match are not reached.
- **`index.html` loses its `<title>`.** React 19 puts the `<title>` of `HeadContent` into `<head>`
  after the static one, and `document.title` reads the first, so the static one would win. The root
  route's own `head` gives the bare `Atrium` while nothing deeper matches. `og:title` stays.
- **A pure `buildPageTitle(...parts)`** (`app/utils/build-page-title`): drops empty parts, appends
  `APP_NAME`, joins with `·`. Each route's `head` is one line over it and `i18n.t(...)` (the `i18n`
  instance of `@shared/i18n`, not a hook: `head` is not a component).
- **Where the data comes from.** A page name: a translation (`titles.*` in `uk` and `en`, one key
  per page, a group of its own so a page heading can be reworded without touching the tab). The
  workspace name: `loaderData` of the `$slug` match, found in `matches` of the `head` context. The
  project key: the `key` param. The task: see below.
- **The task title** is not in a loader today (the dialog reads the project's task list through
  `useTasksQuery`). The `tasks.$number` route gets a loader that `ensureQueryData`s that same list
  (its `queryOptions` is extracted and shared by the hook and the loader, as `ai/rules/react.md`
  allows where a router also loads the query), swallowing a failure; its `head` reads the list from
  `match.context.queryClient` and finds the task with `findTask`. The loader waits for the list:
  from the board it is cached, so the transition is instant; on a deep link the dialog was going to
  fetch the list anyway.
- **A language switch** calls `router.invalidate()` from a `useRefreshTitleOnLanguage` hook mounted
  in the root route (it listens to `languageChanged` of `i18n`): the loaders rerun (the workspace
  and the project are refetched once) and every `head` reruns with the new language.
- **404 and the error screen.** The splat routes (`_shell/$`, `workspaces/$slug/$`) get a `head` of
  their own. For a `notFound()` thrown by a loader, the `head` of the failing match is called with
  `loaderData` undefined and the match status; a shared helper maps `notFound` to the 404 title and
  `error` to the error title. The first implementation step proves in a test that the router passes
  what the helper needs. If `head` cannot see the error, that is reported and no screen is built.
- **No error screen here**: it is MY-579. This issue gives only the error title, through `head` (see
  Answers).

## Routes and titles

| Route (file under `app/routes`)                               | Title (`uk`)                                                                   | Data                                      |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------- |
| `__root`                                                      | `Atrium` (the fallback)                                                        | `APP_NAME`                                |
| `_auth/login`                                                 | `Вхід · Atrium`                                                                | translation                               |
| `_auth/register`                                              | `Реєстрація · Atrium`                                                          | translation                               |
| `_auth/reset.$token`                                          | `Новий пароль · Atrium`                                                        | translation                               |
| `_open/invite.$token`                                         | `Запрошення до простору · Atrium`                                              | translation                               |
| `_shell/` (no workspace)                                      | `Створіть простір · Atrium`                                                    | translation                               |
| `workspaces/$slug/` (overview)                                | `Огляд · <workspace> · Atrium`                                                 | translation + `$slug` loaderData          |
| `workspaces/$slug/` `members`, `log`, `settings`, `projects/` | `Учасники` / `Журнал` / `Налаштування` / `Проєкти` + ` · <workspace> · Atrium` | same                                      |
| `projects/$key/_project` (board, or list by `?view`)          | `Дошка · WEB · Atrium` / `Список · WEB · Atrium`                               | translation + `key` param + `view` search |
| `projects/$key/settings`                                      | `Налаштування · WEB · Atrium`                                                  | translation + `key` param                 |
| `_project/tasks.$number`                                      | `WEB-12 Назва задачі · Atrium`                                                 | params + task list cache                  |
| `_account/account/`, `security`, `shortcuts`                  | `Акаунт`, `Безпека · Акаунт`, `Гарячі клавіші · Акаунт` + ` · Atrium`          | translation                               |
| `_account/admin/users`, `audit`                               | `Користувачі` / `Журнал акаунтів` + ` · Адміністрування · Atrium`              | translation                               |
| the `$` splats and a `notFound()`                             | `Сторінку не знайдено · Atrium`                                                | translation                               |
| a failed loader (error status)                                | `Щось пішло не так · Atrium`                                                   | translation                               |

The `en` column is in the spec. The deepest `head` wins, so the task route overrides the project
route behind its dialog.

## Tests (written first, seen red)

`app/routes/page-titles.spec.tsx`, over `renderRoute` and the existing API stubs:

- each route of the table sets the expected `document.title` (`it.each` over path and title): sign
  in, register, the workspace pages with the name from the stubbed workspace, the project board and
  list (`?view=list`), the project settings, an open task (title from the stubbed list; a number not
  in the list gives `WEB-99 · Atrium`; a failing list gives the key only), the account and admin
  pages;
- an unknown workspace and an unknown path give the 404 title; a failing workspace request (`500`)
  gives the error title;
- moving from the board to a task and back sets each title;
- `setLanguage('en')` while a page is open updates `document.title` to the `en` text; back to `uk`
  restores it;
- `buildPageTitle` (a spec beside it): joins, drops empty parts, always ends with `Atrium`.

`LocaleShape` already guarantees that the `uk` and `en` `titles` groups have the same keys.

## Files touched

- new: `app/utils/build-page-title/` (util + spec), `app/hooks/use-refresh-title-on-language/`,
  `app/routes/page-titles.spec.tsx`.
- edited: the route files above (`head`), `__root.tsx` (`HeadContent`, the hook), `features/tasks`
  (the extracted `tasksQueryOptions`, exported through `queries`), `shared/i18n/locales/uk.ts` and
  `en.ts` (`titles`), `index.html` (no `<title>`).
- `route-tree.gen.ts` does not change: no route file is added.

## Docs

- `ai/map/web.md`: one line on tab titles (`head` per route, `HeadContent` in the root,
  `buildPageTitle`, the language refresh); the file has room (43 of 120 lines).
- `ai/rules/react.md`: one bullet: a route gives its title through `head` and `buildPageTitle`, a
  page never writes `document.title`; a new route adds its `titles.*` key in both locales.
- `README.md`: checked at the docs step, changed only if its Features line is made wrong.
- No decision record: the rule covers the convention.

## Commits on the branch

1. `docs:` this spec and plan (one commit, before any code).
2. `feat:` `buildPageTitle`, the `titles` locale group, `HeadContent` in the root, `head` of the
   auth, open, account, admin, workspace and project routes, no `<title>` in `index.html`, the
   language refresh; tests first.
3. `feat:` the title of an open task: extracted `tasksQueryOptions`, the loader of `tasks.$number`,
   its `head`.
4. `feat:` the titles of the 404 and of a failed load (no error screen: MY-579).
5. `docs:` `ai/map/web.md` and `ai/rules/react.md`.

Each `feat:` commit holds its own tests, written first and seen red. Verification: the commands of
`AGENTS.md`, then by hand at desktop width and 390 px, in both schemes: open a task, the board and
the settings and read the three tab titles; switch the language in the account and read the tab
again; open an unknown address and stop the API for the error screen.

## Answers (author and orchestrator, final)

All recommendations below were accepted, except question 7.

- 1: the project key is the context: `Дошка · WEB · Atrium`, `Список · WEB · Atrium` by `?view`,
  `Налаштування · WEB · Atrium`.
- 2: the task route loader `ensureQueryData`s the task list through the shared `queryOptions`; a
  loader failure is swallowed.
- 3: a task not in the list is `WEB-99 · Atrium`.
- 4: no live update on a rename; 5: `head` and `HeadContent`, a language switch calls
  `router.invalidate()`.
- 6: `<title>` leaves `index.html`, `og:title` stays; 8: own `titles.*` keys; 9 and 10 as
  recommended.
- 7: **title only.** No `ErrorPage` and no `defaultErrorComponent`: the error screen is MY-579. The
  error title comes from `head` of the failed route (or the root) if router 1.170.46 lets `head` see
  the error; if it cannot, that is reported and no screen is built.

## Where the build differs from the text above

- **`TitleHost` instead of the root component.** When a loader fails, the router's default error
  screen replaces the whole root route component, so a `HeadContent` there is gone and the error
  title is never rendered (`head` itself does see the failure: a failed match has `status: 'error'`,
  a missing one `'notFound'`). `HeadContent` and the language refresh therefore live in `TitleHost`,
  the router's `InnerWrap`; the root route keeps only its `head`.
- **One helper decides every title.** `getPageHead(matches, ...parts)` checks `matches` for an
  `error` or `notFound` status first, so each route calls it the same way and the failed route needs
  no title of its own.
- **Context from the cache, not from `loaderData`.** `getWorkspaceName` and `getTaskTitle` read the
  query cache the loader warmed (typed through `queryOptions`), which is how a child route sees the
  workspace of `$slug`.
- **`loadTasks`** uses `queryClient.query({ ..., staleTime: 'static' })`: `ensureQueryData` is
  deprecated here.
- **Commits.** The page titles, the task title and the 404 and error titles are one `feat:` commit:
  they share `getPageHead` and one spec file. The docs are the second commit.

## Open questions (the author confirms; recommendation first)

Settled above; kept as the record of what was asked.

1. **Project page.** Recommended: `Дошка · WEB · Atrium` / `Список · WEB · Atrium` by `?view`, the
   key (not the name) as the context, as in the issue. Alternative: the name,
   `Дошка · Website · Atrium`.
2. **Task title.** Recommended: `WEB-12 Назва задачі · Atrium` (as in the issue; the key already
   names the project), the loader of the task route waits for the task list. Alternative: do not
   wait; a deep link then keeps `WEB-12 · Atrium` because `head` does not rerun when the list
   arrives: not recommended.
3. **A task that is not in the list** (wrong number, failed list): `WEB-99 · Atrium`. Alternative:
   the 404 title. Recommended: the key, as the dialog shows its own not-found state.
4. **Update on a rename.** Recommended: not live; the title follows at the next navigation or
   language switch. Making it live needs a component subscribed to the queries, a second mechanism
   beside `head`.
5. **Language switch through `router.invalidate()`.** Recommended: it refetches the workspace and
   the project once per switch (a rare action). Alternative: a `DocumentTitle` component over
   `useMatches` and `useTranslation` instead of `head`: live for the language and renames, but it
   departs from the issue's `head`/`HeadContent` and duplicates the title logic.
6. **Remove `<title>` from `index.html`.** Recommended: yes (the static one would win in
   `document.title`); the cost is a tab without a title for the moments before the script runs.
   Alternative: keep it and accept two `<title>` elements: not recommended.
7. **Error screen scope.** Recommended: add a small `ErrorPage` as `defaultErrorComponent` in this
   issue (commit 4), as none exists. Alternative: only the title, for a screen another task adds.
8. **Own `titles.*` keys** instead of reusing the heading keys (`members.title`, `overview.title`,
   ...). Recommended: own keys (about 20 short strings in two files), so a heading can change
   without the tab.
9. **Context of account and admin pages**: `Безпека · Акаунт · Atrium`,
   `Користувачі · Адміністрування · Atrium`, the account root with no context. Alternative: no
   context part outside a workspace.
10. **Order of the parts.** The issue's order (specific, context, app) puts the workspace name after
    the page name; kept for all pages. Confirm: a bookmark list sorted by title then groups by page,
    not by workspace.
