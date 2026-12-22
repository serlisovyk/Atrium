# Specs

The archive of specs: how the product should behave, as seen from outside. For the API: the
endpoints, their request and response shapes, status codes, error codes and access. For the web app:
what a screen shows, its loading, empty and error states, keyboard and screen reader behavior. A
file is `<YYYY-MM-DD>-<slug>.md`, with the slug of the branch `my-<n>-<slug>`; a spec that spans
several issues is named after its topic. A spec is written when a task changes observable behavior
and committed with the plan, in one commit, before any code (`ai/workflow.md`, step 5). Read only
the spec of the feature you change.

- [Atrium: project design](2026-12-04-atrium-design.md): the intent, goals and non-goals, the
  architecture and stack, security, the phases and what is left to the builder. The source of every
  decision record dated 2026-12-04.
- [Account and workspaces](2026-12-04-account-and-workspaces-design.md): auth, workspaces with
  roles, invite links, the account page, the server admin, the audit log and the app shell.
- [User registration](2026-12-05-user-registration.md): `POST /api/v1/auth/register`, its rules,
  answers and the `User` model.
- [Login and access token](2026-12-05-login-access-token.md): `POST /api/v1/auth/login`, the access
  token, the global guard and `GET /api/v1/auth/me`.
- [Refresh sessions](2026-12-05-refresh-sessions.md): the refresh token cookie,
  `POST /api/v1/auth/refresh` and `logout`, rotation and reuse detection.
- [Auth rate limits](2026-12-05-auth-rate-limit.md): the per-address limits of registration, login
  and refresh and the `429` answer.
- [Web session](2026-12-05-web-session.md): the in-memory access token, the session query, the
  refresh on `401` and the Web Lock between tabs.
- [Auth screens](2026-12-05-auth-screens.md): the login and registration screens, the field error
  codes of `details` and the errors of a submit.
- [Dialog, avatar and toast](2026-12-05-dialog-avatar-toast.md): the modal, the initials avatar and
  the self-closing toast of `@atrium/ui`.
- [Workspaces](2026-12-05-workspaces.md): create and list workspaces, the slug rules, `SLUG_TAKEN`.
- [Protected routes](2026-12-05-protected-routes.md): who sees the shell and the auth screens, the
  `redirect` parameter and logout.
- [Password change](2026-12-05-password-change.md): change the password, log out everywhere,
  `WRONG_PASSWORD`.
- [Account settings](2026-12-05-account-settings.md): the name, language and theme of the account,
  `GET` and `PATCH /api/v1/account`.
- [Workspace by slug](2026-12-05-workspace-by-slug.md): the membership guard, open and rename a
  workspace, `FORBIDDEN`, the last opened workspace.
- [Server admin and bans](2026-12-05-server-admin.md): the admin by env, the account list, ban and
  unban.
- [Workspace members](2026-12-05-workspace-members.md): the members routes, who may do what to whom,
  the owner cannot leave.
- [Workspace shell](2026-12-05-workspace-shell.md): the addresses `/` and `/w/<slug>`, the create
  screen, the create dialog, the header switcher.
- [Account page](2026-12-05-account-page.md): the `/account` screen, the language and theme
  following the account from device to device.
- [Account security sections](2026-12-05-account-security.md): the password form and "log out
  everywhere" on `/account`.
- [Workspace delete and transfer](2026-12-05-workspace-delete-transfer.md): the delete and transfer
  routes, owner only.
- [Overview and members](2026-12-05-overview-members.md): what each role sees and can do on the
  overview, the members page and in the sidebar.
- [Password reset links](2026-12-05-password-reset-links.md): the admin reset link, the public check
  and reset, one answer for an invalid link.
- [Invite links](2026-12-05-invite-links.md): create, list and revoke under
  `/api/v1/workspaces/:slug/invites`.
- [Invite preview and join](2026-12-05-invite-accept.md): `GET` and `POST accept` under
  `/api/v1/invites/:token`, the invalid-link answer, the concurrency rule.
- [Invite dialog](2026-12-05-invite-dialog.md): who sees "Запросити", the dialog, the link shown
  once, the list of active invites and revoke.
- [Workspace settings](2026-12-05-workspace-settings.md): the settings page, who may open it, and
  what saving, transferring and deleting do.
- [Reset page](2026-12-06-web-reset-page.md): the states of `/reset/<token>`, the form and its
  errors, the message on the login screen, the shared invalid-link page.
- [Invite page](2026-12-06-web-invite-page.md): the states of `/invite/<token>`, joining as a guest
  and signed in, what the answers do, an already joined member, the way back after signing in.
- [Audit log: account events](2026-12-06-api-audit-log.md): the append-only log, the six account
  events and the admin's `GET /api/v1/admin/audit`.
- [Invite preview for a member](2026-12-06-invite-member-redirect.md): MY-459, the preview answers a
  member with the workspace slug, so the page sends them in for any link.
- [Audit log: workspace events](2026-12-06-workspace-audit-log.md): the eleven workspace events,
  their details and `GET /api/v1/workspaces/:slug/audit` for owner and admin.
- [Admin users page](2026-12-06-web-admin-users.md): MY-433, the access, the list and the actions of
  `/admin/users`.
- [Audit log pages](2026-12-06-web-audit-logs.md): MY-437, the workspace log and the account log in
  the web app.
- [Page past the end](2026-12-06-web-page-past-end.md): MY-466, a page number past the last page
  goes to the last page on the three paged screens.
- [Workspace address](2026-12-06-workspaces-path.md): MY-470, `/workspaces/<slug>` replaces
  `/w/<slug>`, which redirects.
- [Stale workspace](2026-12-06-stale-workspace.md): MY-471, the workspace refreshes on focus, a lost
  workspace leads to `/` with a toast, a lowered role leaves the settings.
- [Admin account guard](2026-12-06-admin-account-guard.md): MY-477, the 403 on the admin's link, the
  console reset and the per-email login limit.
- [Collapsible sidebar](2026-12-06-collapsible-sidebar.md): MY-472, the desktop sidebar folds to
  icons with a button or `Ctrl+B`, the state is kept.
- [Segmented switch](2026-12-06-segmented-switch.md): MY-474, language and theme as switches in the
  account.
- [Search highlight](2026-12-06-search-highlight.md): MY-475, the matches of the admin users search
  are marked.
- [Keyboard shortcuts](2026-12-06-keyboard-shortcuts.md): MY-478, `G` then a letter opens a
  workspace section, `?` lists the shortcuts, one registry.
- [Content width and overview](2026-12-06-content-width-overview.md): MY-473, a centered content
  column, the overview blocks.
- [Tasks](2026-12-07-tasks-design.md): phase 3, projects, statuses, tasks, board, real-time,
  comments, labels, history, list, sprints, time tracking and templates.
- [API projects](2026-12-07-api-projects.md): MY-491, who creates, lists and opens a project, the
  key rules, `KEY_TAKEN`.
- [Project guests](2026-12-07-project-guests.md): MY-493, what a guest sees, adding and removing a
  guest of a project, `NOT_A_GUEST`.
- [Hotkeys fixes](2026-12-07-hotkeys.md): MY-488, `?` on any layout, the full shortcut list by role,
  sidebar tooltips with only the keys when expanded.
- [Projects: rename, archive, restore, delete](2026-12-07-project-archive.md): MY-492, who may do
  what, the `PROJECT_ARCHIVED` answer, the key typed to delete.
- [Project statuses](2026-12-07-project-statuses.md): MY-497, the status fields, routes, rights,
  reorder, delete and the invariant.
- [Smooth transitions](2026-12-07-smooth-transitions.md): MY-481, smooth state changes and the theme
  cross-fade.
- [Tasks and subtasks](2026-12-08-tasks.md): MY-498, the task fields, subtasks, the assignee,
  routes, rights and how statuses meet tasks.
- [Projects in the web app](2026-12-08-projects-web.md): MY-494, the sidebar section, the list, the
  create dialog, the project page, `G P`.
- [Overlay motion](2026-12-08-overlay-motion.md): MY-482, animated open and close of dialogs, menus,
  tooltips and the toast.
- [Skeletons](2026-12-08-skeletons.md): MY-485, grey placeholders of the row shape while a list
  loads.
- [Account section](2026-12-08-account-section.md): MY-490, `/account` with its own sidebar:
  general, security, shortcuts, the admin pages for a server admin.
- [Project settings](2026-12-08-project-settings.md): MY-495, the settings page of a project:
  rename, guests, archive, delete by key.
- [List rows motion](2026-12-08-list-rows-motion.md): MY-484, rows slide in when a screen opens, a
  new row is highlighted.
- [Page transitions](2026-12-08-page-transitions.md): MY-483, the content column fades when the path
  changes; search-only changes and reduced motion do not animate.
- [Project tasks](2026-12-08-project-tasks.md): MY-501, creating tasks, the temporary list in the
  project page, the estimate input, the key `C`.
- [Default statuses language](2026-12-12-my-654-default-statuses-language.md): MY-654, the default
  statuses of a new project follow the language of its author.
- [Sidebar projects fold](2026-12-12-my-656-sidebar-projects.md): MY-656, the Projects section folds
  (remembered in the sidebar store), shows the first seven and a «Показати всі (N)» link, the open
  project always visible.
- [Project statuses hint](2026-12-12-my-655-project-statuses-hint.md): MY-655, the create-project
  dialog says what statuses and labels the new project gets, and the hint follows the chosen source.
- [Language and theme blocks](2026-12-12-my-657-preferences-blocks.md): MY-657, the account section
  shows language and theme as two separate captioned blocks.
- [Dialog sizes](2026-12-12-my-658-dialog-sizes.md): MY-658, a dialog is narrow, medium or wide; the
  wide one keeps its header in place while the body scrolls.
- [Date field](2026-12-12-my-659-date-field.md): MY-659, a button and a calendar popover with a
  Monday-first grid, quick buttons and the WAI-ARIA date picker keys; the value is a date without a
  time zone.
- [Combobox field](2026-12-12-my-660-combobox-field.md): MY-660, a text input with a list of ready
  values that opens on focus and filters by what is typed; own text stays without a choice.
- [Toast over a dialog](2026-12-12-my-661-toast-over-dialog.md): MY-661, the toast stays above an
  open modal dialog and can be hovered, focused and clicked there.
- [Task dialog in two columns](2026-12-12-my-662-task-dialog-columns.md): MY-662, properties in a
  side panel, every field saved at once and optimistically, title and description on blur, `Escape`
  drops an edit.
- [Deadline and estimate fields](2026-12-12-my-663-deadline-estimate-fields.md): MY-663, the `date`
  field type shows `DateField`, a new `combobox` type shows `ComboboxField`; estimate with ready
  values, no long hint; a date or a preset saves at once in the task dialog.
- [Project header](2026-12-12-my-665-project-header.md): MY-665, title, key and ℹ on the left;
  presence, view switcher, gear and «Нова задача» on the right; the description in a popover.
- [Sprint bar](2026-12-12-my-666-sprint-bar.md): MY-666, the sprint bar shows name and badge, dates
  and goal on a second line, points progress and the days left.
- [Create-task dialog with every property](2026-12-12-my-664-create-task-dialog.md): MY-664, large
  title, description with a mode switch, a row of property chips with popovers, one request with the
  labels, `Ctrl+Enter` creates.
- [List filters](2026-12-12-my-667-list-filters.md): MY-667, search and a «Фільтри» button with the
  count of active filters over the table; the fields in a popover, active filters as chips («Статус:
  A, B +2 ×»), «Скинути фільтри» at the end of the row.
- [Project settings sections](2026-12-12-my-668-project-settings-sections.md): MY-668, the settings
  page of a project shows a menu of seven sections (a select on a phone) and the card of the chosen
  one at its own address.
- [Time report of a sprint and of a period](2026-12-13-my-535-time-report.md): MY-535, the «Час»
  view of a project: the sprint or period report, two date fields in the address, time per person
  and per task, the states.
- [Audit log search and filters](2026-12-13-audit-search.md): MY-671, the filters of both audit
  routes, how the text matches, the days in UTC, the errors and the isolation.
- [Task template events](2026-12-13-my-648-template-events.md): MY-648, what the events carry, who
  gets them and how the section and the dialog react.
- [Audit log filters (web)](2026-12-13-my-672-audit-filters.md): MY-672, search and a «Фільтри»
  popover over both audit logs: type groups, author, period, chips, nothing-found state.
- [Task count in the time report](2026-12-13-my-680-time-report-task-count.md): MY-680, `taskCount`
  in a row of `people`: the different top-level tasks with counted time.
- [Workload by person in the project analytics](2026-12-13-my-625-analytics-workload.md): MY-625,
  what a row counts, who is listed, the period of the summary, `404` for a member and a guest.
- [Task count column in the time report](2026-12-14-my-681-time-report-task-count.md): MY-681, a
  «Задач» column in the people table; the team row counts the tasks with time.
- [Skip link and focus on a page change](2026-12-14-my-581-skip-link-focus.md): MY-581, the skip
  link, the focus on the `h1` after a path change, and when it stays put.
- [Checkboxes in the task description](2026-12-14-my-636-description-checkboxes.md): MY-636, task
  list items as checkboxes in markdown, toggled in the task description by those who may edit,
  read-only elsewhere.
- [Component showcase of packages/ui](2026-12-14-my-644-ui-showcase.md): MY-644, the dev-only page
  `/dev/ui` with every component of `@atrium/ui` in its states, themes and languages.
- [Drafts of comments and descriptions](2026-12-14-my-637-text-drafts.md): MY-637, a comment or
  description in progress survives closing the dialog and a reload; a note offers to discard it.
- [Help section](2026-12-14-my-587-help-section.md): MY-587, a help open to everyone with sections,
  client search over titles and subheadings, a `uk` fallback for a missing translation, entry points
  in the header and on the login page.
- [Help texts for the current modules](2026-12-15-my-588-help-texts.md): MY-588, seven help sections
  in `uk` and `en`, the shortcuts list reused in the help, «Що таке…?» links from the app.
- [Privacy page](2026-12-15-my-589-privacy-page.md): MY-589, an open `/privacy` with the stored
  data, the cookie, the storage keys, who sees what and how long, in `uk` and `en`, with the date of
  the last change.
- [Avatar image and file drop zone](2026-12-15-my-553-avatar-image-drop-zone.md): MY-553, an image
  in the avatar with initials until it loads, a square shape, and a drop zone that checks type and
  size before a file leaves it.
- [Request logs and the request id](2026-12-15-my-560-request-logs.md): MY-560, the `X-Request-Id`
  header, the one-line request log, what is never logged, `LOG_LEVEL`.
- [Task trash](2026-12-15-my-566-task-trash.md): MY-566, what deleting, restoring and the trash
  endpoints do, and what a trashed task is for every other read.
- [Accessibility settings](2026-12-15-my-585-accessibility-settings.md): MY-585, text size,
  contrast, underlined links and less motion kept in the account and in the browser, a header
  dialog, a section in `/account`.
- [Trash page and undo](2026-12-15-my-567-trash-page.md): MY-567, deleting a task with an undo
  toast, and the project trash page with its rights and states.
- [Rate limits in Redis and behind a proxy](2026-12-15-my-562-redis-rate-limits.md): MY-562,
  counters that survive a restart, fail-open when Redis is down, `TRUST_PROXY` and
  `X-Forwarded-For`.
- [Demo seed: base, admin, people and workspaces](2026-12-15-my-577-demo-seed.md): MY-577, what
  `pnpm demo:seed` creates, refuses and prints, the admin scenarios, the demo people and workspaces.
- [Demo seed: projects, sprints and tasks](2026-12-15-my-683-demo-seed-tracker.md): MY-683, what the
  tracker part of `pnpm demo:seed` creates and prints.
- [Search over tasks and projects](2026-12-15-my-606-search-api.md): MY-606,
  `GET /workspaces/:slug/search` on full-text search and trigrams, the words, the typos, the key,
  the guest, the order, the fragment.
- [Automatic purge of the task trash](2026-12-16-my-568-trash-purge.md): MY-568, the 30-day
  retention, the `purgeAt` field, the nightly `trash-purge` job, the caption in the trash row, the
  privacy texts.
- [Sample project for a new workspace](2026-12-16-my-639-sample-project.md): MY-639, the endpoint,
  who may call it, the key, what the sample holds.
- [Search palette](2026-12-16-my-609-search-palette.md): MY-609, `Ctrl+K` opens a palette over the
  search API, the states, the groups, the keys, the recent tasks.
- [Search over comments](2026-12-16-my-608-comment-search.md): MY-608, the `comments` group, who
  finds what, the palette group, the comment marked in the feed.
- [Admin: state of the background jobs](2026-12-16-my-569-admin-jobs.md): MY-569, `GET /admin/jobs`
  over the BullMQ schedulers and kept runs, `POST /admin/jobs/:name/run`, the audit event, the
  `{ summary, counts }` result.
- [First steps in a new workspace](2026-12-16-my-640-first-steps.md): MY-640, the card on the
  overview page, its three steps, hiding it, the sample project button.
- [Notifications: the table and reading](2026-12-16-my-590-notifications-module.md): MY-590, the
  four endpoints, the item with its resolved objects, the cursor, losing access.
- [Notifications from task and access events](2026-12-16-my-591-notifications-from-events.md):
  MY-591, the types and who gets them, collapsing, `data`, `notification:created`.
- [Commands in the palette](2026-12-16-my-647-palette-commands.md): MY-647, what a command is, the
  list for an empty field, text and `>`, the second step, the usage count.
- [Notifications: the bell and the popover](2026-12-16-my-592-notifications-bell.md): MY-592, the
  counter, the popover and its states, a row by type, what a click does, the live refresh.
- [Saved items: tasks and projects marked for later](2026-12-16-my-599-saved-items.md): MY-599, the
  five endpoints, the item, `isSaved`, losing access.
- [Saved items in the web app: the star and the «Збережене» page](2026-12-17-my-600-saved-web.md):
  MY-600, the star in the task dialog and the project page, the `/saved` page, its states.
- [Task watchers: who hears about a task](2026-12-17-my-593-task-watchers.md): MY-593, the two
  routes, who watches by themselves, the recipients, `isWatching` and `watcherCount`, losing access.
- [Audit text filter: searchTerm](2026-12-19-my-776-audit-search-term.md): MY-776, `?searchTerm=` of
  both audit logs and of their screen addresses instead of `?q=`.
- [Workspace search: searchTerm](2026-12-19-my-786-search-term.md): MY-786, `?searchTerm=` of the
  workspace search and of the help address instead of `?q=`.
- [List pagination](2026-12-19-my-739-list-pagination.md): MY-739, `page`/`pageSize`/`total` on five
  lists, a cursor on the members autocomplete, «Показати ще» in the web.
- [Write limits of projects and members](2026-12-20-my-790-api-list-write-limits.md): MY-790, `409`
  `PROJECTS_LIMIT` and `WORKSPACE_MEMBERS_LIMIT`, the texts of the create-project form and the
  invite page.
- [Notification preferences](2026-12-21-my-595-notification-preferences.md): MY-595, `GET` and `PUT`
  of `/account/notification-preferences`, the whole list replaced, `400` for an unknown type, the
  queue skips a disabled type.
- [Notification settings screen](2026-12-21-my-598-notification-settings-screen.md): MY-598, the
  page `/account/notifications`, the groups, saving on a toggle with rollback and a toast, the
  states.
- [Personal access tokens](2026-12-21-my-542-api-access-tokens.md): MY-542, `POST`/`GET`/`DELETE` of
  `/account/access-tokens`, the secret shown once, scopes, `findActive`, audit events.
- [Deadline reminders](2026-12-21-my-633-api-deadline-reminders.md): MY-633, `task_due_soon` and
  `task_overdue` for the assignee once per due date, daily at 06:00 UTC, the preferences apply.
- [Access tokens page](2026-12-21-my-543-web-access-tokens.md): MY-543, the page
  `/account/access-tokens`, the list and its states, the create dialog and the secret shown once,
  revoking, the connection guide.
- [Task edit conflict](2026-12-21-my-698-api-task-edit-conflict.md): MY-698, `expectedUpdatedAt` on
  the task update, `409 TASK_EDIT_CONFLICT` with the current task in `details.task`, no write on a
  conflict.
- [MCP endpoint](2026-12-21-my-544-api-mcp-endpoint.md): MY-544, `POST /api/v1/mcp` with a personal
  token, `401` and `403`, the tools `get-my-account` and `update-my-settings`, what never goes
  through MCP.
- [MCP tools of workspaces](2026-12-22-my-545-mcp-workspace-tools.md): MY-545, list, read, create
  and change a workspace and read its audit log through MCP, scopes and errors.
- [MCP project tools](2026-12-22-my-547-mcp-project-tools.md): MY-547, the MCP tools of projects and
  their guests: scopes, roles, errors, the guest chosen by email.
- [MCP tools of members and invites](2026-12-22-my-546-mcp-member-tools.md): MY-546, list, change
  and remove members, list, create and revoke invites: scopes, roles, errors.
- [Web: task edit conflict](2026-12-22-my-701-web-task-edit-conflict.md): MY-701, the warning, its
  two actions and what stands still meanwhile.
- [MCP tools of statuses](2026-12-22-my-548-mcp-status-tools.md): MY-548, the MCP tools of the
  statuses of a project, chosen by name, scopes and errors.
- [MCP tools of tasks](2026-12-22-my-549-mcp-task-tools.md): MY-549, the MCP tools of tasks and the
  board: inputs by key, name and email, sizes, errors.
- [File upload in the API](2026-12-22-my-551-api-file-upload.md): MY-551, the four endpoints, the
  purposes with their types and sizes, the errors.
- [MCP tools of labels and sprints](2026-12-22-my-810-mcp-labels-sprints.md): MY-810, the two read
  tools, the `labels` and `sprint` inputs of the task tools, errors.
- [File links and removal with a workspace](2026-12-22-my-552-api-file-links.md): MY-552, the batch
  endpoint of links, what a link serves, the removal of a deleted workspace's files.
- [A subtask stays in the sprint of its parent](2026-12-22-my-811-api-subtask-sprint.md): MY-811,
  `null` for a subtask, restoring one, completing a sprint.
- [Avatar of an account in the API](2026-12-22-my-554-api-account-avatar.md): MY-554, setting and
  removing it, where `avatarUrl` is answered, the errors, the sweep.
- [Web: the header on a phone](2026-12-22-my-812-web-phone-header.md): MY-812, the menu of language,
  theme and accessibility, what happens without room.
- [Web: the header from 48 rem](2026-12-22-my-834-web-wide-header.md): MY-834, what gives way and in
  what order when the header has no room.
