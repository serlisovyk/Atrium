# Notifications: the bell and the popover

**Goal:** MY-592. `features/notifications` shows the counter in the header and the list in a
popover; the behavior is in `specs/2026-12-16-my-592-notifications-bell.md`. It reads the API of
MY-590 and meets the creation of MY-591 half way.

**Decisions:** none new; it follows `hooks-return-ispending`, `events-invalidate-the-cache` and
`own-components-and-css-modules`.

## Author's answers (issue, 2026-12-16)

1. A popover at the bell, positioned by Floating UI; `Esc` and a click outside close it natively; on
   390 px the full width under the header.
2. No toast on a new notification.
3. The next page by a «Показати ще» button, no infinite scroll.
4. Collapsing is the API's (MY-591): an unread notification of the same type on the same task is
   updated and its event count is in `data`; the web shows «3 нових коментарі» from it and never
   groups rows.
5. `notification:created` is declared in `packages/shared` among the realtime events; MY-591
   declares the same name, the merge conflict is resolved at the merge.

## Design

- **Shared:** `SOCKET_EVENT.NOTIFICATION_CREATED = 'notification:created'` and
  `notificationCreatedEventSchema` (`{ id, type }`) in `realtime`. The name is kept exactly for
  MY-591.
- **Types of MY-591.** `NOTIFICATION_TYPE` on `main` holds `task_assigned` and
  `task_status_changed`; MY-591 adds `task_commented`, `project_guest_added` and `invite_accepted`.
  The web does not need the new values to compile, so they are **not** added here: the texts are
  keyed by the type string (`notifications.types.<type>` in both locales), the icons by
  `NOTIFICATION_ICONS: Record<string, LucideIcon>` with a default for an unknown type, and the text
  and icon helpers take the type as a `string`. After both merge nothing is missing, and an unknown
  type still renders.
- **The event count.** The key is not fixed by MY-591 yet; the web reads `data.count` (a positive
  integer, a `zod` schema in the feature) and falls back to `1`. If MY-591 names it differently,
  `notificationCountSchema` is the one place to change.
- **Feature `features/notifications`** (layout of `features/audit`): `notifications-service`
  (`list(cursor)`, `unreadCount`, `markRead(id)`, `markAllRead()`; the `204` ones answer
  `emptyResponseSchema`), `queries` (`useUnreadCountQuery`, `useNotificationsQuery` over
  `useInfiniteQuery`, `useMarkNotificationReadMutation`, `useMarkAllNotificationsReadMutation`: both
  `meta.invalidates` the `NOTIFICATIONS` key, which covers the counter and the list), `hooks`
  (`useNotificationBell`, `useNotificationsRealtime`, `useNotificationText`), `components`,
  `constants`, `schemas`, `types`, `utils` (`formatUnreadCount`, `getNotificationCount`,
  `getNotificationIcon`, `getNotificationTarget`), `testing`.
- **Keys and routes:** `API_QUERY_KEYS.NOTIFICATIONS`, with `.NOTIFICATIONS_UNREAD_COUNT` and
  `.NOTIFICATIONS_LIST` under it; `API_ROUTES.NOTIFICATIONS`, `.NOTIFICATIONS_UNREAD_COUNT`,
  `.NOTIFICATIONS_READ_ALL`, `notificationRead(id)`.
- **The popover:** `usePopoverPanel` of `shared/hooks` as it is (`ProjectDescription` and the
  filters panel use it); the panel is `popover="auto"`, `position: fixed`, 26rem wide and
  `min(26rem, 100%)` of the viewport so on a phone it is the full width, and the default placement
  of the shared Floating UI options (`bottom-start` with `flip` and `shift`) keeps it inside the
  screen. The list mounts only while the popover is open (`isOpen`), so the list query runs on
  opening; an invalidation while closed only marks it stale. A click on a row is caught on the panel
  (`closest` of the row selector) which hides it, as `Menu` does.
- **Row target:** `getNotificationTarget(notification)` returns `task`, `project`, `workspace` or
  nothing; `NotificationLink` switches on it and renders a router `Link` per kind (typed `to` and
  `params`), or a button.
- **Header:** `NotificationBell` joins `HeaderActions` before `HelpLink`; the badge is a count chip
  like the one of the filters button. The panel width is the token `--notifications-width` (26rem).
- **Texts:** a row text takes the task as one `{{task}}` (`WEB-12 Title`), a missing object as a
  dash; the collapsed forms of the three task types are plural keys
  (`notifications.collapsed.<type>`) over `count`, picked when `count` is above `1`.
- **Docs and help:** the README feature line, `ai/map/web/features/shell.md` and `folders.md`, the
  plans and specs indexes, a short paragraph in the `start` help section.

## Steps (each is a commit)

1. `docs:` this plan and the spec.
2. `feat:` the realtime event `notification:created` in `@atrium/shared`.
3. `feat:` the service, the keys and the routes of the notifications.
4. `feat:` the bell with the counter in the header and the popover with the list, reading one or
   all, «Показати ще», the states and the live refresh by the socket event (one commit: a bell that
   opens nothing is not a step to stop at).
5. `docs:` README, the maps, the indexes, the help text.

## Tests (written first, seen red)

- `notificationCreatedEventSchema`: accepts `{ id, type }`, rejects a missing id or an unknown type.
- `notificationsService`: the list with and without a cursor, a bad payload throws, the counter,
  `read` and `read-all` post and accept `204`.
- `formatUnreadCount` (`0`, `99`, `100`), `getNotificationCount` (a number, missing, broken),
  `getNotificationTarget`, `useNotificationText` for all five types and the plural forms.
- `NotificationBell` over the real header: the number, none at zero, `99+`, the `uk` plural names,
  the open state; the popover: rows with their unread mark, a click on a row opens the task and
  posts `read` and the counter drops, «Позначити все прочитаним» zeroes it, «Показати ще» adds the
  second page, the empty, loading and error states with the retry, `Esc` closes and returns the
  focus, the socket event refreshes the counter and an open list.

## Limits

- Nothing creates notifications on `main` until MY-591, so before both merge the list holds only
  what a seed or a test inserts and the schema of the response knows the two types of MY-590; the
  texts of the three others are tested through `useNotificationText`.
- The CSS of the feature is 640 B gzipped; with it the bundle was over the 22 kB budget
  (`pnpm size`). The author raised the CSS budget to 24 kB (decision of 2026-12-16), in the commit
  of the bell.

## Verification

- The checks of `AGENTS.md`; `pnpm size` after the build (the CSS budget is tight).
- By hand on the demo seed with notifications inserted by SQL against a throwaway API: the keys of
  the spec, desktop and 390 px, keyboard and mouse, light and dark, more than 20 rows, 100+ unread.
