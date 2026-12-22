# Watching a task in the web app: the «Стежити» button

**Goal:** MY-596. `features/watching` gives the button for a task; the behavior is in
`specs/2026-12-18-my-596-watch-toggle.md`. It reads the API of MY-593; the API is not changed
(`taskWithWatchSchema` of `@atrium/shared` already carries `isWatching` and `watcherCount`).

**Decisions:** none new; it follows `hooks-return-ispending`, `events-invalidate-the-cache` and
`own-components-and-css-modules`, and copies the optimistic pattern of the star (`features/saved`,
MY-600).

## Author's answers (issue, 2026-12-18)

1. An archived project: the button works as usual (the MY-593 spec allows watching the tasks of an
   archived project: a personal setting, not a change of the task). This answers item 3 of the
   issue: nothing is hidden or disabled by the archive.
2. A guest gets the button for the tasks of their project (the API lets them in).

## Design

- **Feature `features/watching`**, next to `saved`: `watching-service`, `queries`, `hooks`,
  `components`, `utils`, `types`, `testing`. The star is its closest sibling; a feature of its own
  keeps `features/tasks` from growing.
- **Routes:** `API_ROUTES.projectTaskWatch(slug, key, number)`. The service has `watch` and
  `unwatch` (`PUT` and `DELETE`, `204` accepted through `emptyResponseSchema`).
- **One mutation**, `useWatchTaskMutation(slug, key)`; variables `{ number, isWatching }`.
  `onMutate` cancels the tasks of the project, keeps them in the context, patches the task with
  `patchTaskWatch` (flips `isWatching`, `watcherCount` plus or minus one, not below zero) and
  `onError` restores them; `meta.invalidates` holds the tasks of the project.
- **Components:** `WatchTaskButton` (`task`, `projectKey`) uses `useWatchTask`, which also shows the
  toast. Exported from the feature and used by `TaskDialog`; its header holds the parent link, the
  watch button and the star.
- **Texts:** `watching.*` in `uk` and `en`: `watch`, `unwatch`, `named` with plural forms (uk `one`
  / `few` / `many` / `other`, en `one` / `other`), `watchError`, `unwatchError`.
- **Test stubs:** `createWatchApi(initial)` answers the two endpoints, holds who watches and the
  count, can fail the writes; `stubTasksApi` gets an option `getWatch(task)` so a refetch after the
  press agrees with the `PUT`.
- **Docs:** the README feature line, the web app maps (task dialog line, the feature list), this
  plan with the spec.

## Steps (each is a commit)

1. `docs:` this plan and the spec.
2. `feat:` the button: service, route, mutation with the optimistic patch, `WatchTaskButton` in the
   task dialog, the stub options, the texts.
3. `docs:` the README and the maps.

## Tests (written first, seen red)

- `watchingService`: `PUT` and `DELETE` of the watch path, `204`.
- `API_ROUTES.projectTaskWatch`.
- `patchTaskWatch`: turning on and off, the count never below zero, other tasks untouched, an
  undefined list.
- `WatchTaskButton` in the real `TaskDialog`: not pressed with the «Стежити» name; a press sends
  `PUT`, the button is pressed at once and the count grows and stays after the refetch; a second
  press sends `DELETE`; a task watched before shows pressed with its count; a failed `PUT` and a
  failed `DELETE` flip it back with the toast; it shows in an archived project and works there.

## Verification

- The checks of `AGENTS.md`; `pnpm size` after the build.
- By hand against a throwaway API on the demo seed: watch and unwatch a task, reload, a guest, an
  archived project; desktop and 390 px, keyboard and mouse, light and dark.
