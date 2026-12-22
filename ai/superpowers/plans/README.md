# Plans

The archive of task plans: what will change and how it will be verified. A file is
`<YYYY-MM-DD>-<slug>.md`, with the slug of the branch `my-<n>-<slug>`, so the plan, the spec, the
branch and the issue pair up; a plan that spans several issues is named after its topic. A plan is
written for a non-trivial task and committed together with its spec, in one commit, before any code
(`ai/workflow.md`, step 5). A plan cites the records in `ai/decisions/`, it does not retell them.
Read only the plan of the feature you change.

- [Repo foundation](2026-12-04-repo-foundation.md): root tooling, agent docs, the shared package,
  the API and web skeletons with a health check, the dev database and CI.
- [UI base and app shell](2026-12-04-ui-base-and-shell.md): `packages/ui`, the router, i18n and the
  shell, with the decision records they need.
- [Visual style "Clarity"](2026-12-05-visual-style.md): task 7 of MY-396, the tokens, font, icons
  and shell look the author picked from three mockups.
- [Code conventions](2026-12-05-code-conventions.md): MY-402, the author's review of MY-396 as
  rules, and the code brought in line with them.
- [Text fields and spinner](2026-12-05-text-fields-spinner.md): MY-409, `TextField`, `PasswordField`
  and `Spinner` in `packages/ui`.
- [User registration](2026-12-05-user-registration.md): MY-405, the `User` model and
  `POST /api/v1/auth/register`.
- [Login and access token](2026-12-05-login-access-token.md): MY-406, login, the access token, the
  global guard and `GET /api/v1/auth/me`.
- [Refresh sessions](2026-12-05-refresh-sessions.md): MY-407, the refresh token cookie, rotation,
  reuse detection, `POST /api/v1/auth/refresh` and `logout`.
- [Auth rate limits](2026-12-05-auth-rate-limit.md): MY-408, `@nestjs/throttler` on registration,
  login and refresh, `TOO_MANY_REQUESTS`.
- [Web session](2026-12-05-web-session.md): MY-410, the axios instance and `BaseService`, the
  refresh on `401` and the session query.
- [Split the auth module](2026-12-05-split-auth-module.md): MY-438, `modules/users` and
  `modules/sessions` out of `modules/auth`.
- [Auth screens](2026-12-05-auth-screens.md): MY-411, the login and registration screens, field
  error codes in `details`.
- [Test files named *.spec](2026-12-05-spec-test-files.md): MY-439, every `*.test.ts(x)` renamed to
  `*.spec.ts(x)`.
- [Web pages layer](2026-12-05-web-pages-layer.md): MY-441, `src/pages`, `App` at the root of `app`,
  i18n utils, the `LocalStorage` class, `API_URL`.
- [Workspaces](2026-12-05-workspaces.md): MY-414, the `Workspace` and `Membership` models, `POST`
  and `GET /api/v1/workspaces`, the slug built from the name.
- [Shared slugs](2026-12-05-shared-slugs.md): MY-442, the `slugs` topic of `packages/shared`: the
  format, the transliteration and `toSlug`, moved out of the workspaces module.
- [Zustand access token and the axios instance](2026-12-05-zustand-axios-instance.md): MY-440, the
  access token in a Zustand store, a shared refresh promise without a Web Lock, `axios.instance`.
- [Dialog, avatar and toast](2026-12-05-dialog-avatar-toast.md): MY-418, `Dialog`, `Avatar` and
  `Toast` in `packages/ui`.
- [Protected routes](2026-12-05-protected-routes.md): MY-412, route guards in `beforeLoad`, the
  return address after a sign-in, the user menu and logout.
- [Password change](2026-12-05-password-change.md): MY-428, `POST /api/v1/account/password` and
  `logout-all`, the session id in the access token.
- [Layouts](2026-12-05-layouts.md): MY-443, `base-layout` and `auth-layout` in `app/layout/` with
  shared `constants/` and `hooks/`, `register.d.ts` in `app/types/`, the rule on where they live.
- [Query client in the provider](2026-12-05-query-client-in-provider.md): MY-444, the `QueryClient`
  created inside `QueryProvider`, the router created in `App` with it.
- [Playwright login scenario](2026-12-05-playwright-login.md): MY-413, `apps/web/e2e`, the first
  browser scenario on its own API and throwaway database.
- [Config-driven Form](2026-12-05-config-form.md): MY-445, `Form` in `shared/forms` built from a
  schema and a field array, login and register on it, the form hooks gone.
- [Account settings](2026-12-05-account-settings.md): MY-427, the language and theme of the user,
  `GET` and `PATCH /api/v1/account`.
- [Workspace by slug](2026-12-05-workspace-by-slug.md): MY-415, the membership guard, `GET` and
  `PATCH` `/api/v1/workspaces/:slug`, the last opened workspace.
- [Server admin and bans](2026-12-05-server-admin.md): MY-431, `ADMIN_EMAIL`, the admin guard, the
  account list, ban and unban, a banned account refused.
- [Workspace members](2026-12-05-workspace-members.md): list, change a role, remove and leave, the
  role matrix, `OWNER_CANNOT_LEAVE`.
- [Workspace shell](2026-12-05-workspace-shell.md): MY-419, the shell under `/w/<slug>`, the create
  screen and dialog, the header switcher.
- [Account page](2026-12-05-account-page.md): MY-429, `/account` with the profile and "Language and
  theme", the language and theme of the account applied after login and saved on change.
- [Account security sections](2026-12-05-account-security.md): MY-430, the "Пароль" and "Сеанси"
  sections of `/account`, change the password and log out on every device.
- [Workspace delete and transfer](2026-12-05-workspace-delete-transfer.md): MY-417, delete by name,
  give the workspace to another member.
- [Overview and members](2026-12-05-overview-members.md): MY-420, the overview with the members, the
  members page (role, remove, leave) and the sidebar items by role.
- [Invite links](2026-12-05-invite-links.md): MY-422, the `Invite` model, create, list and revoke
  under `/api/v1/workspaces/:slug/invites`, the token stored as a hash.
- [Coverage report](2026-12-05-coverage-tests.md): MY-447, `pnpm test:coverage` and tests for the
  uncovered branches of web, shared and ui.
- [Password reset links](2026-12-05-password-reset-links.md): MY-432, the `PasswordResetLink` model,
  the admin route that makes a link and the public routes that reset a password with it, the token
  stored as a hash.
- [Invite preview and join](2026-12-05-invite-accept.md): MY-423, look at a link by its token and
  join with it, one answer for every invalid link, a one-use link spent once under concurrency.
- [Invite dialog](2026-12-05-invite-dialog.md): MY-424, the "Запросити" dialog, the copy of the
  link, the list of active invites and revoke on the members page.
- [Workspace settings](2026-12-05-workspace-settings.md): MY-421, the settings page: name and
  address, ownership transfer, deleting.
- [API race tests](2026-12-06-api-race-tests.md): MY-448, tests for rows that changed between a
  check and a write and for unknown database errors.
- [UI ConfirmDialog](2026-12-06-ui-confirm-dialog.md): MY-453, `ConfirmDialog` in `packages/ui`
  replaces `MemberConfirmDialog`, a shared "Cancel" i18n key.
- [Reset page](2026-12-06-web-reset-page.md): MY-434, the page `/reset/<token>`, the shared
  invalid-link page and the message on the login screen after a reset.
- [Feature testing folders](2026-12-06-web-feature-testing.md): MY-454, feature stubs and fixtures
  move from `shared/testing` to `features/<name>/testing/`.
- [Dialog initial focus](2026-12-06-ui-dialog-focus.md): MY-455, `Dialog` focuses the first control
  of its body, `ConfirmDialog` focuses "Cancel".
- [Invite page](2026-12-06-web-invite-page.md): MY-425, the page `/invite/<token>`: join signed in
  or by registering, the way back through `redirect`, a member of a spent link goes straight in, the
  shared invalid-link page.
- [API audit log](2026-12-06-api-audit-log.md): MY-435, the `AuditEvent` model, the six account
  events and `GET /api/v1/admin/audit`.
- [Button as a link](2026-12-06-ui-button-link.md): MY-461, `Button` with `href` renders a link,
  `ButtonLink` for the router, the invite page actions use it.
- [Invite member redirect](2026-12-06-invite-member-redirect.md): MY-459, an optional access token
  on the invite preview and the member redirect without the extra accept.
- [API workspace audit log](2026-12-06-api-workspace-audit.md): MY-436, the eleven workspace events
  and `GET /api/v1/workspaces/:slug/audit`.
- [Reset token parameter](2026-12-06-reset-token-param.md): MY-463, the token in the path of the
  reset routes is validated by a zod schema with a maximum length.
- [Audit log append-only](2026-12-06-audit-append-only.md): MY-460, a PostgreSQL trigger rejects
  `UPDATE` and `DELETE` of `audit_events`; the integration cleanup stops deleting events.
- [Admin users page](2026-12-06-web-admin-users.md): MY-433, `/admin/users` for the server admin and
  the `isServerAdmin` flag on `me`.
- [Integration test isolation](2026-12-06-integration-test-isolation.md): MY-464, one email domain
  per integration file, tests read and count only their own rows.
- [Split the map](2026-12-06-split-ai-map.md): MY-462, `ai/map.md` as an index and a map per area in
  `ai/map/`, endpoints left to OpenAPI.
- [Invite and join scenario](2026-12-06-e2e-invite-join.md): MY-426, the second Playwright scenario:
  an owner invites, a second browser context joins by the link.
- [Audit log pages](2026-12-06-web-audit-logs.md): MY-437, the workspace log and the account log in
  the web app.
- [Page past the end](2026-12-06-web-page-past-end.md): MY-466, one shared redirect to the last page
  for the workspace log, the account log and the user list.
- [Workspace address](2026-12-06-workspaces-path.md): MY-470, the web address of a workspace is
  `/workspaces/<slug>`, the old `/w/<slug>` paths redirect.
- [Orange palette](2026-12-06-orange-palette.md): MY-467, black, white and orange tokens in
  `packages/ui`, a focus ring token and the style of text links.
- [Stale workspace](2026-12-06-stale-workspace.md): MY-471, the open workspace follows the server on
  focus, a lost workspace leads to `/` with a toast, a lowered role leaves the settings.
- [Admin account guard](2026-12-06-admin-account-guard.md): MY-477, no reset link for the server
  admin, a console reset script and a login limit per email.
- [Dialog focus ring](2026-12-06-dialog-focus-ring.md): MY-469, the body of `Dialog` leaves room for
  the ring of a focused field, so it is no longer clipped.
- [Logo and favicon](2026-12-06-logo-favicon.md): MY-468, the floor-plan logo component, favicons, a
  web manifest, Open Graph and `theme-color` meta tags, `robots.txt`.
- [Collapsible sidebar](2026-12-06-collapsible-sidebar.md): MY-472, the desktop sidebar folds to
  icons with a button or `Ctrl+B`, the state is kept in `localStorage`.
- [Audit event icons](2026-12-06-audit-event-icons.md): MY-476, a lucide icon in a coloured circle
  on every row of the workspace log and the accounts audit log, by category, one map in
  `features/audit`.
- [Segmented switch](2026-12-06-segmented-switch.md): MY-474, the language and theme of the account
  as segmented switches with a sliding highlight.
- [Search highlight](2026-12-06-search-highlight.md): MY-475, the admin users search marks the
  matches in the name and the email.
- [Keyboard shortcuts](2026-12-06-keyboard-shortcuts.md): MY-478, `G` then a letter opens a
  workspace section, `?` lists the shortcuts, one registry.
- [Content width and overview](2026-12-06-content-width-overview.md): MY-473, a centered content
  column, the workspace overview with members, recent events and invites.
- [Section card](2026-12-07-section-card.md): MY-479, one `Card` in `packages/ui` for the cards of
  the workspace overview.
- [Fractional ranks](2026-12-07-fractional-ranks.md): MY-496, own base-62 fractional indexes in
  `packages/shared`, `rankBetween` and `initialRanks`.
- [API projects](2026-12-07-api-projects.md): MY-491, the `projects` table, create, list and open a
  project by its key under `/api/v1/workspaces/:slug/projects`.
- [Project guests](2026-12-07-project-guests.md): MY-493, the `project_guests` table, a guest sees
  only their projects, add, list and remove a guest of a project.
- [Button contrast](2026-12-07-button-contrast.md): MY-480, white text on a dark orange primary
  button, neutral selected and hovered states.
- [Layout scroll jumps](2026-12-07-layout-scroll-jumps.md): MY-486, a stable scrollbar gutter and
  `minmax(0, 1fr)` grid tracks so the layout does not jump.
- [Hotkeys fixes](2026-12-07-hotkeys.md): MY-488, `?` on any layout, the full shortcut list by role,
  sidebar tooltips with only the keys when expanded.
- [Project rename, archive and delete](2026-12-07-project-archive.md): MY-492, the archive as a
  read-only rule checked by one service method, delete confirmed by the key.
- [Project statuses](2026-12-07-project-statuses.md): MY-497, the statuses table, the default set
  and copy at creation, the status routes, the invariant.
- [Select arrow](2026-12-07-select-arrow.md): MY-487, a lucide chevron inside `SelectField` with the
  same inset as the text, a long value is cut before it.
- [Smooth transitions](2026-12-07-smooth-transitions.md): MY-481, motion tokens, smooth state
  changes and a theme cross-fade.
- [Flaky API tests](2026-12-08-flaky-api-tests.md): MY-539, cheap argon2 in tests so parallel runs
  stop timing out, an audit test reads only its own event.
- [Tasks and subtasks](2026-12-08-tasks.md): MY-498, the tasks table with a per-project number
  counter, subtask and assignee rules, the task routes, the closing time.
- [Projects in the web app](2026-12-08-projects-web.md): MY-494, the `projects` feature, the sidebar
  section, key suggestion in `shared/forms`, `G P`.
- [Card border](2026-12-08-card-border.md): MY-540, a subtle border on `Card` so the overview cards
  keep their edge in the dark scheme.
- [Overlay motion](2026-12-08-overlay-motion.md): MY-482, animated open and close of dialogs, menus,
  tooltips and the toast.
- [Skeletons](2026-12-08-skeletons.md): MY-485, `Skeleton` in `ui` and placeholder rows instead of
  spinners in the lists.
- [Account section](2026-12-08-account-section.md): MY-490, a shared sidebar shell, the account
  layout and pages, the avatar link instead of the user menu.
- [Project settings](2026-12-08-project-settings.md): MY-495, the project settings page, guests,
  archive strip, the two error messages.
- [List rows motion](2026-12-08-list-rows-motion.md): MY-484, rows of four lists slide in on
  opening, a new row is highlighted.
- [Page transitions](2026-12-08-page-transitions.md): MY-483, a fade of the content column when the
  path changes.
- [Project tasks](2026-12-08-project-tasks.md): MY-501, the `tasks` feature of the web app: the
  create dialog, the key `C`, the temporary list grouped by status, the estimate input.
- [Redis environment](2026-12-08-redis-environment.md): MY-506, Redis in the dev compose, CI and the
  manual check; `REDIS_URL` required and validated.
- [Access services](2026-12-10-api-access-services.md): MY-615, `WorkspaceAccessService` and
  `ProjectAccessService` as leaf modules, the visibility condition out of `shared/`.
- [Model owner services](2026-12-11-model-owner-services.md): MY-618, every Prisma model read and
  written through the service of its owner module, `tasks/cascade`.
- [API without ternaries](2026-12-11-api-no-ternaries.md): MY-621, guards instead of ternaries in
  returns and with `await`, `toPagination`, `leave` and `remove` of the members, a script that
  catches inside `run`.
- [Split the rules](2026-12-11-split-rules.md): MY-632, the big rules files and the web map as
  folders of files by topic, with a README each.
- [Presence test flakes](2026-12-11-my-622-presence-flakes.md): MY-622, silence windows that wait
  for the list of a join, a longer timeout for one load-bound statuses test.
- [Page transition flicker](2026-12-12-my-649-page-transition-flicker.md): MY-649, the old page no
  longer flashes back for a frame at the end of a page transition (fill mode of the content group).
- [Default statuses language](2026-12-12-my-654-default-statuses-language.md): MY-654, the default
  statuses of a new project in the author's language (`uk` or `en`), both sets in `packages/shared`.
- [Multi-select option layout](2026-12-12-my-652-multiselect-option-layout.md): MY-652, the option
  text on the left, the check at the right edge, the arrow of `MultiSelectField`.
- [Board fills the window](2026-12-12-my-653-board-full-height.md): MY-653, the board takes the
  window height on a wide screen, columns scroll inside, the strip scrollbar at the bottom; dnd-kit
  autoscroll is enough.
- [Board column from the keyboard](2026-12-12-my-673-board-column-keyboard.md): MY-673, a column
  moves one place per arrow: only columns are offered to `sortableKeyboardCoordinates`, a 1px
  vertical step keeps the strip scroll moving it.
- [Sidebar projects fold](2026-12-12-my-656-sidebar-projects.md): MY-656, the fold state in
  `useSidebarStore`, a pure cut to seven plus the open project, a fold button in the `SidebarLink`
  row.
- [Project statuses hint](2026-12-12-my-655-project-statuses-hint.md): MY-655, a hint under the
  statuses select of the create dialog that follows the choice (`hintComponent` in `shared/forms`).
- [Language and theme blocks](2026-12-12-my-657-preferences-blocks.md): MY-657, language and theme
  in the account as two captioned groups, a row on a wide screen and a column at 390 px.
- [Dialog sizes](2026-12-12-my-658-dialog-sizes.md): MY-658, `Dialog` gets `size` (narrow 28rem,
  medium 36rem by default, wide 60rem almost the window high) as `data-size`; confirms narrow, the
  task dialogs wide.
- [Date field](2026-12-12-my-659-date-field.md): MY-659, `DateField` in `@atrium/ui`: a calendar
  popover, a `YYYY-MM-DD` string computed in UTC, texts and language by props, no date library.
- [Combobox field](2026-12-12-my-660-combobox-field.md): MY-660, `ComboboxField` in `@atrium/ui`: a
  manual popover list and ARIA combobox like `MultiSelectField`, the value is the input text,
  parsing stays with the user.
- [Toast over a dialog](2026-12-12-my-661-toast-over-dialog.md): MY-661, the toast host is a manual
  popover that goes by a portal into the open modal dialog, so its link and close button stay
  usable.
- [Task dialog in two columns](2026-12-12-my-662-task-dialog-columns.md): MY-662, one save path per
  field (`useSaveTaskField`, `useTaskField`), an optimistic `useUpdateTaskMutation`, a grid layout
  with a side panel.
- [Deadline and estimate fields](2026-12-12-my-663-deadline-estimate-fields.md): MY-663,
  `DateFormField` and `ComboboxFormField` in `shared/forms`, `onChoose` and `onKeyDown` for
  `ComboboxField`, estimate presets from `formatEstimate` text.
- [Project header](2026-12-12-my-665-project-header.md): MY-665, the project page puts the title on
  the left and the actions on the right; the description is an ℹ popover.
- [Sprint bar](2026-12-12-my-666-sprint-bar.md): MY-666, the sprint bar of the board: name with a
  badge, dates and goal below, a points `<progress>` with days left, the complete button.
- [Create-task dialog with every property](2026-12-12-my-664-create-task-dialog.md): MY-664,
  `labelIds` on create, a `PopoverChip` layer in `shared/forms` (`variant: 'chip' | 'title'`), one
  form and one request for both create paths.
- [List filters](2026-12-12-my-667-list-filters.md): MY-667, a shared `usePopoverPanel`,
  `TaskListFiltersPanel` and `TaskListFilterChips`; the count and the chips come from the address
  params.
- [Project settings sections](2026-12-12-my-668-project-settings-sections.md): MY-668, one route
  `settings/{-$section}`, a list of sections as data, `Card` for every section, a menu or a select.
- [Time report of a sprint and of a period](2026-12-13-my-535-time-report.md): MY-535, a fourth
  project view, the `features/time-report` feature, the scope and period helpers, the contract gap
  for the per-person task count.
- [Audit log search and filters](2026-12-13-audit-search.md): MY-671, `q`, `type`, `actorId`, `from`
  and `to` on both audit logs; the ids and the count of a page by parameterised raw SQL, no index.
- [Task template events](2026-12-13-my-648-template-events.md): MY-648, `task-template:*` events to
  the project room, the web refreshes the templates.
- [Audit log filters (web)](2026-12-13-my-672-audit-filters.md): MY-672, `shared/filters`
  (`ListFilters`, `useSearchText`) taken out of the task list; audit groups by object, the address
  to `toAuditRequest`.
- [Task count in the time report](2026-12-13-my-680-time-report-task-count.md): MY-680, `taskCount`
  per person, counted from the rolled sums, no new query.
- [Workload by person in the project analytics](2026-12-13-my-625-analytics-workload.md): MY-625,
  `GET .../analytics/workload` for the owner and the admin: three `groupBy` on the assignee, one on
  the author, the unassigned row apart.
- [Task count column in the time report](2026-12-14-my-681-time-report-task-count.md): MY-681, the
  `taskCount` column in «Час по людях», the team count from the task rows.
- [Transactions through runTransaction](2026-12-14-my-674-run-transaction.md): MY-674, the client of
  a transaction in `AsyncLocalStorage`, read from `PrismaService.db`; no client parameter in the
  owner services.
- [Skip link and focus on a page change](2026-12-14-my-581-skip-link-focus.md): MY-581, `SkipLink`,
  `useFocusPageOnNavigate` on the router's `onRendered`, `focusPage` on the `h1`; no live region.
- [Checkboxes in the task description](2026-12-14-my-636-description-checkboxes.md): MY-636,
  `remark-gfm` in the renderer and toggling `- [ ]` items in the description with the ordinary task
  `PATCH`.
- [A repository layer, piloted](2026-12-14-my-675-repository-pilot.md): MY-675, `UsersRepository`,
  `RefreshTokensRepository`, `PasswordResetLinksRepository`, `AuditEventsRepository`; services keep
  checks, errors and mapping.
- [Component showcase of packages/ui](2026-12-14-my-644-ui-showcase.md): MY-644, the lazy dev-only
  route `/dev/ui`, the `ui-showcase` feature and the test that every exported component has a
  section.
- [Drafts of comments and descriptions](2026-12-14-my-637-text-drafts.md): MY-637, `shared/drafts`:
  the text of a comment and of a description kept in `localStorage` per user and task, restored with
  a note, cleared on send, save and logout.
- [Repositories in workspaces](2026-12-14-my-676-workspaces-repository.md): MY-676,
  `WorkspacesRepository`, `MembershipsRepository`, `InvitesRepository`, `WorkspaceAccessRepository`;
  the access leaf keeps its own reads.
- [Repositories in the projects area](2026-12-15-my-677-projects-repository.md): MY-677,
  `ProjectsRepository`, `ProjectAccessRepository`, `ProjectGuestsRepository`, `StatusesRepository`,
  `LabelsRepository`, `TaskLabelsRepository`, `SprintsRepository`; the counters and the status
  invariant stay as they were.
- [Repositories in the tasks area](2026-12-15-my-678-tasks-repository.md): MY-678,
  `TasksRepository`, `TaskEventsRepository`, `TaskCommentsRepository`, `TaskCascadeRepository`,
  `TaskLinksRepository`; the project lock and the writes stay in one service transaction.
- [Repositories in time entries, timers and task templates](2026-12-15-my-679-time-templates-repository.md):
  MY-679, `TimeEntriesRepository`, `TaskTimersRepository`, `TaskTemplatesRepository`,
  `TaskTemplateLabelsRepository`; the ESLint rule that keeps `this.prisma.db` in repositories.
- [Windows high contrast mode](2026-12-14-my-583-forced-colors.md): MY-583, `forced-colors: active`:
  the selected tokens, outlines for boundaries drawn by a background, kept colour of swatches, the
  manual check list.
- [Help section](2026-12-14-my-587-help-section.md): MY-587, `/help` and `/help/$section` in a
  layout of their own, open to everyone; texts from markdown files per language, client search over
  titles and subheadings.
- [Help texts for the current modules](2026-12-15-my-588-help-texts.md): MY-588, the texts of the
  seven sections, `HELP_SECTION_ID`, `HelpTopicLink` and its five places.
- [Privacy page](2026-12-15-my-589-privacy-page.md): MY-589, `/privacy` in the help mechanism
  (`getLocalizedText`, `useCurrentLanguage` moved to shared), the facts read from the code,
  `PrivacyLink` in four places.
- [Bundle size budget](2026-12-15-my-643-bundle-size-budget.md): MY-643, `size-limit` with the file
  preset, gzip budgets for the entry JS chunk, all JS and all CSS, `pnpm size` and its CI step.
- [Bundle headroom](2026-12-18-my-785-bundle-headroom.md): MY-785, route chunks that really split
  through the Vite config, the size budget split into the entry and the other JS chunks.
- [Avatar image and file drop zone](2026-12-15-my-553-avatar-image-drop-zone.md): MY-553, `Avatar`
  with `src` and `shape`, `FileDropZone`, `isFileAccepted`, the showcase sections.
- [Request logs and the request id](2026-12-15-my-560-request-logs.md): MY-560, `nestjs-pino` with
  `pino-pretty` in development, JSON in production, `LOG_LEVEL`, `X-Request-Id` in the request
  context, one line per request with redaction.
- [Task trash](2026-12-15-my-566-task-trash.md): MY-566, soft delete with `deletedAt`, the trash
  list, restore, final deletion, `ACTIVE_TASK` in every task query.
- [Accessibility settings](2026-12-15-my-585-accessibility-settings.md): MY-585, four `User` fields,
  a persisted store and attributes on `<html>`, a settings block in a header dialog and in
  `/account`.
- [Trash page and undo](2026-12-15-my-567-trash-page.md): MY-567, the project trash page, the undo
  toast of a deletion, the toast action, `parentKey` in the trash item.
- [Rate limits in Redis and behind a proxy](2026-12-15-my-562-redis-rate-limits.md): MY-562,
  `RedisCounter`, a Redis storage for the throttler, `FailureLimiter` on it, fail-open,
  `TRUST_PROXY`.
- [Demo seed: base, admin, people and workspaces](2026-12-15-my-577-demo-seed.md): MY-577,
  `pnpm demo:seed` and `--reset`, the scenarios and registry, the narrow owner-service methods, the
  past-date repository.
- [Internal events: the bus, tasks and statuses](2026-12-15-my-574-event-bus.md): MY-574,
  `EventsModule`, `*.events.ts` of the tasks area and statuses, `realtime/listeners/`.
- [Demo seed: projects, sprints and tasks](2026-12-15-my-683-demo-seed-tracker.md): MY-683, virtual
  time and one date-shift step, the tracker scenarios, the registry projects.
- [One origin in production](2026-12-15-my-563-one-origin.md): MY-563, one origin behind a reverse
  proxy, no CORS, the decision, the README scheme, the origin rule, the cookie check.
- [Internal events: projects, members, workspaces and the rest](2026-12-15-my-575-event-bus-rest.md):
  MY-575, the events of projects, guests, members, workspaces, labels, sprints, templates and
  timers, the import rule for `RealtimeService`.
- [Playwright scenarios in CI](2026-12-15-my-578-e2e-in-ci.md): MY-578, the `e2e` job, browser
  cache, retries and traces in CI, report artifacts.
- [Dependabot](2026-12-15-my-641-dependabot.md): MY-641, weekly grouped updates of npm and GitHub
  Actions, no automerge, bot pull requests merged locally, the decision.
- [Dependency audit in CI](2026-12-15-my-642-dependency-audit.md): MY-642, the `audit` job,
  `pnpm audit:deps`, the two advisories fixed, the `effect` override and when to drop it.
- [BullMQ queues and the nightly maintenance](2026-12-15-my-565-bullmq-maintenance.md): MY-565, the
  `maintenance` queue, the cleanup of expired rows, the stop of forgotten timers, the
  `maintenance:run` script, the decision.
- [Search over tasks and projects](2026-12-15-my-606-search-api.md): MY-606, the migration, the
  `tsvector` column in Prisma, the SQL, the `search` module, the steps.
- [Automatic purge of the task trash](2026-12-16-my-568-trash-purge.md): MY-568, the 30-day
  retention, the `trash-purge` job, `purgeAt` in the trash response, the caption, the privacy texts.
- [Sample project for a new workspace](2026-12-16-my-639-sample-project.md): MY-639,
  `POST /workspaces/:slug/projects/sample`, who may call it, the key scheme, the services it calls.
- [Search palette](2026-12-16-my-609-search-palette.md): MY-609, `features/search`, the groups, the
  debounce, `shared/recent-tasks`, the `openSearch` key, the header button, `Dialog` `placement`.
- [Search over comments](2026-12-16-my-608-comment-search.md): MY-608, the `comments` group of the
  search, the migration, the palette group, the jump to a comment by the hash.
- [Admin: state of the background jobs](2026-12-16-my-569-admin-jobs.md): MY-569, the schedulers as
  the source of job names, the `jobs` module, the audit type and its migration, the web group, the
  steps.
- [First steps in a new workspace](2026-12-16-my-640-first-steps.md): MY-640, `features/onboarding`,
  `shared/first-steps`, the sample-project button, the data each step reads, the hide flag.
- [Admin: background jobs screen](2026-12-16-my-570-admin-jobs-screen.md): MY-570, `/admin/jobs`,
  the run button, the two-second poll for a minute, the `409` and the stale row.
- [Notifications: the table and reading](2026-12-16-my-590-notifications-module.md): MY-590, the
  `notifications` module, the model and its partial index, resolving names on read, the clean-up
  listeners, the steps.
- [Commands in the palette](2026-12-16-my-647-palette-commands.md): MY-647, `features/commands`, the
  `>` prefix, the second step, the frequent commands, `shared/command-usage`, the steps.
- [Notifications from task and access events](2026-12-16-my-591-notifications-from-events.md):
  MY-591, the facts on the bus, the `notify` queue, the dispatch, collapsing, the socket event, the
  demo scenario, the steps.
- [Notifications: the bell and the popover](2026-12-16-my-592-notifications-bell.md): MY-592,
  `features/notifications`, the popover, the row texts by type and the event count,
  `notification:created`, the steps.
- [Saved items: the table, the endpoints and `isSaved`](2026-12-16-my-599-saved-items.md): MY-599,
  the `saved` module, the model and its CHECK, access on save, `isSaved` in one query, the clean-up
  listeners, the steps.
- [Property-based tests of the fractional ranks](2026-12-17-my-697-rank-properties.md): MY-697,
  `fast-check` in `packages/shared`, the measured rank-length limit, the test helper, the
  properties, the steps.
- [Saved items in the web app: the star and the page](2026-12-17-my-600-saved-web.md): MY-600,
  `features/saved`, one mutation per kind with the optimistic patch, the star, the `/saved` page in
  the account layout, the steps.
- [Task watchers: the table, the endpoints, the recipients and the counts](2026-12-17-my-593-task-watchers.md):
  MY-593, the model and its backfill, the watchers and watching sub-features, `isWatching` in two
  queries, the dispatch recipients, the steps.
- [Indexes under two foreign keys](2026-12-18-my-735-fk-indexes.md): MY-735, `Notification.actorId`
  and `Task.deletedById`, the audit of the other keys, the steps.
- [The docs check](2026-12-18-my-734-docs-check.md): MY-734, `scripts/docs-check/`, the hard and
  soft limits, the link check, its test and the root wiring, the steps.
- [Readable request-logger options](2026-12-18-my-766-logger-options.md): MY-766, named functions
  for the pino options, one cached parse of the request, the hidden and quiet paths from their
  owners, the steps.
- [Env without defaults](2026-12-18-my-763-env-without-defaults.md): MY-763, every variable
  required, `ADMIN_EMAIL` empty means off, the schema constants and the transform split in
  `common/config`, the test env helper, CI, the steps.
- [Order in common and shared](2026-12-19-my-765-common-shared-order.md): MY-765, owners of
  single-use constants and utils, `shared/request-context`, `APP_OPTIONS`, `toErrorReason`,
  `runConsoleScript`, the steps.
- [Audit text filter: searchTerm](2026-12-19-my-776-audit-search-term.md): MY-776, `q` to
  `searchTerm` in the shared schema, the API and the web audit feature, the other `q` parameters
  left, the steps.
- [Required code in toSocketError](2026-12-19-my-747-socket-error-code.md): MY-747, no default code,
  the unit spec for both codes, the steps.
- [Workspace search: searchTerm](2026-12-19-my-786-search-term.md): MY-786, `q` to `searchTerm` in
  the shared search schema, the API and the web search and help features, the steps.
- [List pagination](2026-12-19-my-739-list-pagination.md): MY-739, the plan of the pagination of
  saved, invites, trash, time entries and the project members autocomplete, the cap on task links.
- [Flaky feed realtime spec](2026-12-19-my-798-web-task-feed-flaky-spec.md): MY-798, the cause of
  the cold first wait of `use-task-feed-realtime.spec`, a named timeout for that wait, the steps.
- [Global timeouts for the cold start of the web specs](2026-12-19-my-799-web-cold-waits.md):
  MY-799, the measurements, `testTimeout` 15 s and `asyncUtilTimeout` 3 s in the web config, the
  steps.
- [Members page overflow](2026-12-19-my-793-web-members-overflow.md): MY-793, the shell header with
  all labels is wider than the header at 1024 px; labels follow the header width through a container
  query.
- [Parallel integration specs](2026-12-19-my-797-api-parallel-integration.md): MY-797, a Postgres
  database and a Redis database per vitest worker, the per-worker adapter channel, the steps.
- [UI: closed combobox list](2026-12-19-my-792-ui-combobox-closed-list.md): MY-792, `display` of a
  popover list only in its open state, a CSS-text spec, the steps.
- [Sub-features of the API in their own folders](2026-12-19-my-761-api-subfeature-folders.md):
  MY-761, a folder per sub-feature with its own route or provider, the audit route in its
  controller, the steps.
- [Simpler queue processors](2026-12-20-my-767-api-queue-processors.md): MY-767, worker logging as
  functions in `common/queue`, await in the maintenance processor, notify job types, the steps.
- [Verify: lint and test of the change](2026-12-20-my-800-verify-changed-lint-test.md): MY-800, lint
  of the changed files, tests of the affected packages by the package graph, when a full lint is
  forced, the steps.
- [API: unload tasks](2026-12-20-my-769-api-tasks-unload.md): MY-769, utils by meaning, a trash
  repository, reports service and repository, constants by group, files under ~300 lines, the steps.
- [API: readability of notifications, realtime, saved, timers](2026-12-20-my-773-api-notifications-readability.md):
  MY-773, a named timer stop source, socket event and room constants, a named error handler for the
  socket queue, `create` dropped, the steps.
- [API: readability of identity, admin, workspaces, audit](2026-12-20-my-772-api-identity-readability.md):
  MY-772, createOwnLink, controllers that only call, cascade by ids, toPublicUser, named constants
  and conditions, the steps.
- [API: readability of the tracker](2026-12-20-my-774-api-tracker-readability.md): MY-774, grouping
  instead of a filter in a map, guards, helpers for the feed references, three services split by
  scenario, the steps.
- [Process: agent self-review, one check of main per merge batch](2026-12-20-my-801-agent-self-review-one-main-check.md):
  MY-801, the agent walks the self-review before the report, one `verify:full` and one integration
  run per batch of approved branches, the steps.
- [Shared: paged schemas through `pagination`](2026-12-20-my-791-shared-pagination-schemas.md):
  MY-791, a page size default parameter of the common query schema, admin users, audit and comments
  built on it, the tasks list left alone, the steps.
- [Process: ESLint and Prettier over Biome](2026-12-20-my-803-eslint-prettier-over-biome.md):
  MY-803, the rejection of Biome recorded after a measurement, what was measured, when to look
  again, the steps.
- [API tests: flakes under load](2026-12-20-my-802-api-flaky-tests-under-load.md): MY-802, the
  members test builds its crowd with createMany, the unreproduced ECONNRESET, the evidence under
  load.
- [API: socket token expiry from the verification](2026-12-20-my-746-api-socket-token-expiry.md):
  MY-746, one verification gives the user and `exp`, `readTokenExpiry` goes, the steps.
- [API: narrow RealtimeService](2026-12-20-my-744-api-narrow-realtime-service.md): MY-744,
  `toProject` and `toWorkspace` private, the timer's server stop through `publishToProject` with an
  `originId` override, the steps.
- [API: duplicate helpers, constants and roles](2026-12-20-my-770-api-duplicate-helpers-and-roles.md):
  MY-770, one home per helper, `NON_GUEST_ROLES` and one meaning of «editor», three lines of the
  self-review, the steps.
- [Process: CI variables for the agent's integration run, batch size](2026-12-20-my-804-process-ci-env-and-batch-size.md):
  MY-804, the integration suite on the agent's containers with the variables of the CI job, a batch
  of tasks of similar size, a big task merged on its own, the steps.
- [API: room join without a response](2026-12-20-my-743-api-room-join-without-response.md): MY-743,
  `workspace:join` and `project:join` answer nothing, `RoomJoinResponse`, `JOINED` and `REFUSED` go,
  the tests read the rooms on the server, the steps.
- [API: constants order, selects, row types](2026-12-20-my-771-api-constants-order-and-row-types.md):
  MY-771, the order of constant groups stays a self-review line (no perfectionist rule for top-level
  `const`), selects and orders as constants, row types from `GetPayload`, the steps.
- [API: `@tests` alias](2026-12-20-my-777-api-tests-alias.md): MY-777, `@tests/*` instead of
  `../../../` in the API tests, a lint ban on deeper relative imports, the steps.
- [Process: leaving a socket room](2026-12-20-my-748-process-room-leave-decision.md): MY-748,
  `project:leave` exists and the web sends it, the workspace room has no leave event, a new record
  and the stale line of the old one marked, the steps.
- [API: typed event bus](2026-12-20-my-751-api-typed-event-bus.md): MY-751 with MY-753, the map
  event name → payload in `shared/types`, `emitBusEvent` and `@OnBusEvent` in `common/events` with
  an explicit `suppressErrors`, ESLint for both, the steps.
- [API: write limits of projects and members](2026-12-20-my-790-api-list-write-limits.md): MY-790,
  100 projects and 200 members per workspace like MY-738, the board without a page, the steps.
- [API: tests support layout](2026-12-20-my-778-api-tests-support-layout.md): MY-778,
  `tests/support` in folders, one home per shared helper, constants for the repeated values, the
  steps.
- [Web: translations by area](2026-12-21-my-699-web-locales-by-area.md): MY-699,
  `locales/{uk,en}/<area>.ts` instead of two files of 1500 lines, one top-level key per file, the
  small shared ones in `common.ts`, the steps.
- [API: tests `API_ROUTES` and `api` client](2026-12-21-my-779-api-test-routes-client.md): MY-779,
  one table of routes and one request client instead of `*_PATH`, path builders and supertest
  wrappers in the specs, a lint ban on typed paths, the steps.
- [API: notification preferences](2026-12-21-my-595-notification-preferences.md): MY-595, the table
  of disabled types, the two routes under `account`, the filter in the `notify` job, the steps.
- [API tests: fake Prisma on an engine](2026-12-21-my-780-fake-prisma-engine.md): MY-780, engine,
  schema configs, relations and one cascade table that a test compares with the `.prisma` files, row
  types from Prisma, the steps.
- [Web: notification settings screen](2026-12-21-my-598-notification-settings-screen.md): MY-598,
  the page `/account/notifications`, `Switch` in `@atrium/ui`, saving at once with the full list,
  the admin group, the steps.
- [API: `resolveMember` in `WorkspaceAccessService`](2026-12-21-my-541-resolve-member.md): MY-541,
  the member lookup and the role check of the guard move into the leaf access service so a provider
  outside a route (the MCP tools) gets the same `WorkspaceContext` and the same `404` / `403`, the
  steps.
- [Web: accessibility switches on `Switch`](2026-12-21-my-805-accessibility-switch.md): MY-805,
  optional `icon` in `Switch`, `AccessibilitySwitch` removed, the steps.
- [API: personal access tokens](2026-12-21-my-542-api-access-tokens.md): MY-542, the `AccessToken`
  table, three routes under `/account/access-tokens`, `findActive` for the MCP endpoint, REST
  rejects `atr_`, the steps.
- [API: deadline reminders](2026-12-21-my-633-api-deadline-reminders.md): MY-633, the
  `deadline-reminders` job at 06:00 UTC, two task fields mark the reminded due date, the two types
  join the preferences, the steps.
- [API tests: split specs over 400 lines](2026-12-21-my-781-api-split-big-specs.md): MY-781, 19
  specs split by scenario, the lone specs into their module folder, a `max-lines` ceiling of 400 for
  `apps/api/tests`, the steps.
- [API: split the services over 300 lines](2026-12-21-my-806-api-split-big-services.md): MY-806,
  four services split by scenario with their public API kept, `max-lines` of 300 for `apps/api/src`
  services and utils, the steps.
- [Web: access tokens page](2026-12-21-my-543-web-access-tokens.md): MY-543, the page
  `/account/access-tokens`, `CheckboxGrid` and two generic form additions, the list with paging, the
  secret shown once, the steps.
- [API tests: names, waits, casts](2026-12-21-my-782-api-tests-names-waits-casts.md): MY-782,
  one-letter and participle names, one `describe` label per kind, fixed pauses replaced by waits on
  state, no casts, the ESLint rules that keep them out, the steps.
- [Verify: generated route tree](2026-12-21-my-807-verify-generated-route-tree.md): MY-807, a
  `generated` step after `build` fails when a generated file differs from `HEAD`, the hint says to
  commit the generator's output as it is, the steps.
- [API: task edit conflict](2026-12-21-my-698-api-task-edit-conflict.md): MY-698, optional
  `expectedUpdatedAt` on the task update, one conditional write on `updatedAt`,
  `409 TASK_EDIT_CONFLICT` with the current task, the steps.
- [Process: coverage thresholds](2026-12-21-my-695-coverage-thresholds.md): MY-695, a threshold per
  package one point below the measured coverage, enforced by `verify:full` and CI, the steps.
- [API: MCP endpoint](2026-12-21-my-544-api-mcp-endpoint.md): MY-544, `@nestjs/mcp` on NestJS 11,
  the library's auth gate with our verifier, `@Public()` past the JWT guard, the account tools, the
  steps.
- [API: MCP tools of workspaces](2026-12-22-my-545-mcp-workspace-tools.md): MY-545, five tools over
  the existing services, the roles of the REST routes, no `actorId`, the steps.
- [API: MCP project tools](2026-12-22-my-547-mcp-project-tools.md): MY-547, nine tools over the
  project services, the email lookup in the workspace access service, the steps.
- [API: MCP member and invite tools](2026-12-22-my-546-mcp-member-tools.md): MY-546, six tools, the
  member chosen by email, no leaving, the invite link built on `WEB_URL`, the steps.
- [Web: task edit conflict](2026-12-22-my-701-web-task-edit-conflict.md): MY-701, the warning at the
  field, the version sent, saves in order, drafts with a base.
- [Prettier wraps the documents](2026-12-22-my-808-prettier-prose-wrap.md): MY-808, `proseWrap` at
  100 for `ai/`, the READMEs and the entry points, code blocks left as written, the steps.
- [The high advisory in mysql2](2026-12-22-my-809-mysql2-advisory.md): MY-809, an override until
  Prisma pins a fixed version, the steps.
- [API: MCP status tools](2026-12-22-my-548-mcp-status-tools.md): MY-548, five tools over the status
  services, a status by its name, the steps.
- [API: file storage](2026-12-22-my-550-api-file-storage.md): MY-550, the S3 module, its variables,
  SeaweedFS for development and CI, the health check left alone, the steps.
- [MCP tools of tasks](2026-12-22-my-549-mcp-task-tools.md): MY-549, tasks and the board over the
  task services, a task by its key, bounded answers, the steps.
- [Static analysis with CodeQL](2026-12-22-my-696-codeql.md): MY-696, the workflow, what it leaves
  out, secrets left to GitHub, the steps.
- [File upload in the API](2026-12-22-my-551-api-file-upload.md): MY-551, the presigned POST and its
  confirmation, the `files` table, the checks of a file, the nightly sweep, the steps.
- [MCP tools of labels and sprints](2026-12-22-my-810-mcp-labels-sprints.md): MY-810, two read
  tools, labels and a sprint of a task by name, the steps.
- [File links and removal with a workspace](2026-12-22-my-552-api-file-links.md): MY-552, the
  presigned GET, the batch endpoint, the removal job, the nightly sweep, the steps.
- [Automatic accessibility checks](2026-12-22-my-582-a11y-checks.md): MY-582, the JSX accessibility
  lint, axe in the Playwright scenarios, the steps.
- [A subtask stays in the sprint of its parent](2026-12-22-my-811-api-subtask-sprint.md): MY-811,
  `null` refused for a subtask, restore and sprint completion keep the sprint, the steps.
- [Avatar of an account in the API](2026-12-22-my-554-api-account-avatar.md): MY-554, the column,
  the two endpoints, `avatarUrl` in every answer, the removal and the sweep, the steps.
- [Web: the header on a phone](2026-12-22-my-812-web-phone-header.md): MY-812, one menu for the
  preferences, the logo steps back, a second row as the last resort.
- [Web: the header from 48 rem](2026-12-22-my-834-web-wide-header.md): MY-834, the header measures
  its content and gives up labels, the word, the length of the names.
