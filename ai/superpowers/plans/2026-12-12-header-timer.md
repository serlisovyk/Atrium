# Timer in the header and in the task

**Goal:** MY-533: the header chip of the running timer, the start and stop button in the task
dialog, the icon on a board card, the toast after a stop, the live refresh across tabs. Behavior is
in `../specs/2026-12-12-header-timer.md`; the API is `2026-12-11-task-timer.md` (MY-531, merged). No
change to `apps/api`; no schema is added to `packages/shared` (the timer and event schemas exist).

**Decisions:** `one-timer-per-person`, `time-is-kept-per-person-by-client-day`,
`events-invalidate-the-cache`, `queries-layer-and-api-query-keys`, `hooks-return-ispending`,
`shared-toast-store`.

## Author's answers

- A start on another task needs no confirm: the API stops the running timer and returns its entry,
  the web shows the toast «Записано 25хв у WEB-3».
- At 390 px the chip is the ticking time and «Стоп»; the key goes into the tooltip and the
  `aria-label`.

## Choices made in this plan

- **Where:** inside `features/tasks`, like the time section: the chip and the button need
  `formatEstimate`, `useEstimateUnits`, `getLocalDate`, `getTimeAccess` and the tasks service, and a
  separate feature would import them back. The header imports `TimerChip` and the board card
  `TaskTimerIcon` from `@features/tasks`.
- **Service and queries:** `TasksService` gets `timer`, `startTimer`, `stopTimer`;
  `tasks.queries.ts` gets `useTimerQuery` and two mutations. The key `API_QUERY_KEYS.TIMER` is
  `['timer']`; the routes are `TIMER`, `TIMER_STOP` and `projectTaskTimer`. Both mutations
  invalidate the timer and `projectTasks` of the project the call names (the sums of the task the
  entry went to), nothing more: the stale default means another project refetches when it is opened.
- **Ticking:** `useTimerElapsed(startedAt)` reads the elapsed whole seconds with
  `useSyncExternalStore` (a subscription that fires four times a second, a snapshot that is the
  elapsed seconds from the server `startedAt`), so a browser value that only feeds the render is not
  copied into state by an effect, and the display neither skips nor repeats a second.
  `formatElapsed(milliseconds)` is a pure util.
- **Stop in two places:** `TimerStopButton` takes the timer and its label and is used by the chip
  and by the dialog (`TaskTimerButton` picks it or `TimerStartButton`); both call
  `useShowTimerToast`, which words every stop (saved, saved without a known task, under a minute) in
  one place.
- **Realtime:** `useTimerRealtime` (in `useTimerChip`, so it lives as long as the header) subscribes
  to both events through `useSocketEvents` and invalidates `TIMER`.
- **The toast link:** `useToastStore` gets `link` (`show(message, link?)`, `close` clears it);
  `ToastHost` renders it with the new `ToastLink` and passes it to `Toast` of `@atrium/ui` through
  an `action` slot, a generic one (`ReactNode`): the package knows no router. The feature builds the
  `href` with `router.buildLocation`. The decision `shared-toast-store` said no action until a task
  needs one: this one does, and the record stays valid (a message, a store, a host).
- **Stub:** `stubTimer` in `features/tasks/testing` (GET, start, stop; the stop adds the entry to
  the time entries stub), wired into `stubTasksApi`; a test sets the timer with `setTimer` and the
  stub measures minutes from `startedAt`.
- **Styles:** CSS Modules and tokens only; the key hides below 48 rem with the visually hidden
  pattern the board card uses.

## Tasks

Commits on `my-533-header-timer`; each with its tests written first and seen red.

1. **Docs.** This plan and the spec (`docs:`).
2. **A link in the toast:** store, `Toast` slot, `ToastLink`, host.
3. **Timer data and the chip:** routes, key, service, queries, `formatElapsed`, `useTimerElapsed`,
   `useShowTimerToast`, the stub, `TimerChip` with `TimerStopButton` in the header,
   `useTimerRealtime`, the toast after a stop.
4. **The dialog button:** `TimerStartButton`, the switch toast, access, errors.
5. **The card icon:** `TaskTimerIcon` on `BoardCardContent`.
6. **Docs.** `README.md`, `ai/map/web/features.md` (`docs:`).

## Check

The commands under "Verification" in `AGENTS.md`; then by hand against a throwaway API: a member
starts a timer in a task, goes to another page and the chip runs; a reload continues it; stop from
the header makes the entry in the task and a toast with a link; a start on another task switches the
chip and tells what it saved; a second tab shows and drops the chip by itself; under a minute says
nothing was saved; a guest has the button on their own task only; an archived project has none;
desktop and 390 px, keyboard and mouse, both themes.
