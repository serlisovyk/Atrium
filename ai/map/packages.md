# Map: packages

`packages/shared` and `packages/ui`. The index is `ai/map.md`.

## Shared package (`packages/shared`)

`src/index.ts` is the only public entry. A topic is `src/<topic>/` with `constants/`, `schemas/` and
`types/` inside (a file per resource); the topic and each role have an `index.ts`.

| Topic            | Holds                                                                 |
| ---------------- | --------------------------------------------------------------------- |
| `errors`         | error codes, field error codes, the error envelope schemas            |
| `health`         | the health check answer                                               |
| `auth`, `users`  | register, login, me; the user, email, languages, themes, text sizes   |
| `account`        | account update, password change                                       |
| `admin`          | the server admin's users and jobs                                     |
| `audit`          | audit event types and filters                                         |
| `backups`        | the names of the backup queue and job                                 |
| `workspaces`     | workspaces, members, the role matrix                                  |
| `invites`        | invite links                                                          |
| `password-reset` | reset links                                                           |
| `slugs`          | slug format and `toSlug`                                              |
| `pagination`     | `page`/`pageSize` query, `total`/`page`/`pageSize` answer, limits     |
| `projects`       | projects, guests, `toProjectKey`                                      |
| `statuses`       | statuses, categories, colour palette                                  |
| `labels`         | labels                                                                |
| `sprints`        | sprints, states, request bodies                                       |
| `tasks`          | tasks, bodies, list query, priorities, history, comments, feed, links |
| `task-templates` | task templates                                                        |
| `time-entries`   | time entries, limits                                                  |
| `timers`         | the timer, start request and answers                                  |
| `time-reports`   | the time report by sprint and by period                               |
| `analytics`      | project analytics and workload                                        |
| `notifications`  | notification types and payloads                                       |
| `saved`          | saved items                                                           |
| `search`         | search request and result groups                                      |
| `realtime`       | socket path, event names, `X-Tab-Id`, join and event schemas          |
| `mentions`       | the mention of a person in a comment: find, format                    |
| `ranks`          | fractional ranks (`rankBetween`, `initialRanks`)                      |

- `tsconfig.json` `paths`: `@/*` is the package's own `src`; each app repeats it to typecheck.
- `vite.config.ts`: the library build, one file `dist/index.js`; `package.json` `exports` point
  there.

## UI package (`packages/ui`)

Entries: `.`, `./styles.css`, `./testing`; `dist/` is the build; `@ui/*` is its `src`. No i18n,
router, query or `@atrium/shared`. Icons: `lucide-react`.

| Folder                   | Holds                                                                     |
| ------------------------ | ------------------------------------------------------------------------- |
| `src/components/<name>/` | a component per folder, exported from `src/index.ts`                      |
| `src/constants/`         | `ICON_STROKE_WIDTH`, chart constants                                      |
| `src/hooks/`             | `usePopoverPlacement`, `useElementWidth`                                  |
| `src/utils/`             | popover placement and fit, `wrap-index`, `has-transition`, chart geometry |
| `src/styles/`            | tokens, themes, the reset, `row-motion.css`                               |
| `src/testing/`           | `./testing`: browser stubs for the tests of the apps                      |

Components, by role:

- Actions and display: `button`, `badge`, `card`, `avatar`, `avatar-stack`, `label-chip`,
  `highlight`.
- Feedback: `spinner`, `skeleton`, `skeleton-list`, `empty-state`, `load-error`, `toast`, `tooltip`.
- Layout and overlays: `dialog`, `confirm-dialog`, `menu`, `popover-chip`, `scroll-table`,
  `segmented-switch`, `switch`, `visually-hidden`.
- Fields: `text-field`, `textarea-field`, `password-field`, `select-field`, `multi-select-field`,
  `combobox-field`, `date-field`, `file-drop-zone`.
- Charts: `bar-chart`, `line-chart`; `chart-axes`, `chart-columns`, `chart-data-table` and
  `chart-legend` are their parts.
- Accessibility tokens are switched by `data-contrast`, `data-links` and `data-motion` on `<html>`.
