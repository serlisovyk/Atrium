# Notification settings screen

**Goal:** MY-598. A person turns a notification type off on a page of the account. Spec:
`../specs/2026-12-21-my-598-notification-settings-screen.md`. The API is on `main` (MY-595). Follows
`tanstack-query-for-server-state`, `query-client-defaults`, `own-components-and-css-modules`,
`errors-translated-by-code`; playbook `ai/skills/web-feature.md`.

## Author's answers (2026-12-21, final)

- A page of its own, `/account/notifications`, with a link in `AccountSidebar` (like «Безпека» and
  «Гарячі клавіші»), not a section of `/account`.
- Saving at once on a toggle, optimistic, rollback and a toast on an error, no button. `PUT` always
  sends the whole list of the last `GET`, hidden types with their current values (the API replaces
  the list).
- A new `Switch` in `packages/ui` (native `<input type="checkbox" role="switch">` with a label) and
  its showcase section.
- Groups «Задачі», «Згадки», «Доступ», «Для адміністраторів»; the last only for an owner or admin of
  at least one workspace, the role from the list of workspaces.

## Design

- **`@atrium/ui`:** `Switch` (`label`, `description`, `isChecked`, `onChange`, `isDisabled`), the
  row and the control styled on tokens like the accessibility switches; showcase section `switch`.
  The accessibility switches keep their own component: they carry an icon and sit in another
  feature, so no refactor here.
- **Feature `notifications`** (the owner of the notification model on the web): the service gets
  `preferences()` and `savePreferences(request)`; queries `useNotificationPreferencesQuery` and
  `useSaveNotificationPreferencesMutation` (optimistic: cancel, snapshot, `setQueryData` with the
  request, restore on error, `meta.invalidates` the key). The key `NOTIFICATION_PREFERENCES` is its
  own (`['notification-preferences']`), so marking notifications read never refetches it. A pure
  helper `patchNotificationPreference` builds the next list.
- **Hooks:** `useSetNotificationPreference` (builds the full list, saves, toasts on error) and
  `useIsAdminGroupVisible` (owner or admin of at least one workspace: `useWorkspacesQuery` and
  `MANAGER_ROLES` of `features/workspaces`).
- **Components:** `NotificationSettings` (pending / error / filled), `NotificationSettingsGroup` (a
  section with an `h2` and rows of `Switch`), `NotificationSettingsSkeleton`. The groups are a
  constant (`NOTIFICATION_SETTINGS_GROUPS`: id, types, `isAdminOnly`); a type missing from the
  answer is skipped.
- **Page and route:** `AccountNotificationsPage`, route file `_account/account/notifications.tsx`,
  `ROUTES`, `ACCOUNT_LINKS` (icon `Bell`), `titles.notificationSettings`, `shell.nav.notifications`;
  rows in `page-titles.spec.tsx` and `account-layout.spec.tsx`.
- **Texts:** `notifications.settings.*` in `locales/{uk,en}/notifications.ts`; titles and nav in
  their files.
- **Not done:** realtime refresh of the settings (one person, one list; the query client refetches
  on window focus).

## Steps (test first, each with its code)

1. `feat:` `Switch` in `packages/ui` with its spec and showcase section.
2. `feat:` paths and key (`ROUTES`, `API_ROUTES`, `API_QUERY_KEYS`, their specs), the service with
   its spec, `patchNotificationPreference` and the fixture.
3. `feat:` the screen: the queries, the stub `createNotificationPreferencesApi`, hooks, components,
   constants, texts; specs: turning a type off sends `PUT` with `enabled: false` and the full list
   (a hidden type included), an error restores the switch and shows the toast, the admin group for
   an owner or admin and not for a member, the pending and error states.
4. `feat:` page, route, sidebar link, titles; specs of the layout and of the titles.
5. `docs:` maps (`ai/map/web/features/shell.md`, `ai/map/packages.md`), the help (`start.md`, both
   languages), the two archive READMEs.

## Verification

- `pnpm verify`, `pnpm size`.
- In the browser on an own stack (Postgres, Redis, API on 3112, web on 5192): desktop and 390 px,
  keyboard and mouse, both schemes, `uk` and `en`; the done-when: «Зміна статусу» off, another user
  changes the status of the task, no new row in the bell; a mention still arrives.

## As built

The plan held; the queries and the stub moved from step 2 to step 3, where their tests are.
