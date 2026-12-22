# Timer in the header and in the task

Spec for MY-533: a person starts and stops their timer from the task dialog, sees it run in the
header on every page, and gets a toast with the saved time. The endpoints and events are
`2026-12-11-task-timer.md`.

Author's answers (issue, 2026-12-12):

- Starting a timer on another task needs no confirmation: the API stops the running one and returns
  its entry; the web shows the toast «Записано 25хв у WEB-3».
- At 390 px the chip shows only the ticking time and «Стоп»; the task key goes into the tooltip and
  the `aria-label`.

## The chip in the header

- The header of every screen with a session shows a chip while the person has a timer, and nothing
  while there is none (also while the timer is loading or its request failed). It sits in the
  actions, before the connection status.
- The chip is a link to the task (the task dialog over its project page, in the workspace the task
  belongs to, not the open one) and a button «Стоп». The link holds a clock icon, the task key and
  the elapsed time.
- **Elapsed time** is counted from `startedAt` of the server, not from the moment the page opened,
  and ticks every second; a reload continues it. Format `M:SS`, from an hour on `H:MM:SS` (`0:05`,
  `12:34`, `1:02:03`); a start in the future (a clock that is behind) shows `0:00`. The elapsed time
  is not a live region: nothing is read out every second.
- The link has an `aria-label` («Таймер на WEB-3») and a `title` with the key and the title of the
  task. From 48 rem up the key is visible in the chip; below it only the time and «Стоп» are, the
  key stays for assistive technology and the tooltip.
- «Стоп» stops the timer (`POST /timer/stop`) and disables itself while the request runs. The chip
  is gone when the answer has arrived.

## The task dialog

- The «Час» section has a button next to its heading, for those who may log time on the task (an
  owner, an admin and a member; a guest on their own task; nobody in an archive): **«Запустити
  таймер»** when no timer runs on this task, **«Зупинити таймер»** when one does.
- Start sends the browser's calendar day (`getLocalDate`). A timer that runs on another task is
  stopped by the API in the same call: the toast tells what it saved (below) and the chip moves to
  this task. There is no confirm.
- A failed start or stop shows the toast «Не вдалося запустити таймер» / «Не вдалося зупинити
  таймер».

## The card

- A board card of the task that has the person's timer shows a clock icon with a hidden text «Таймер
  іде» next to its key. Other people's timers are never shown (a person has one timer, their own).

## The toast after a stop

- A stop that saved an entry: «Записано 25хв у WEB-3» (`1г 30хв` for longer ones, `1h 30m` in
  English), with a link «Відкрити» to the task. The key is the key of the task the timer ran on.
- A stop under a minute (`entry` is `null`): «Менше хвилини, не записано», no link.
- When the entry is saved but the task it came from is not known to the tab (the timer was started
  in another tab a moment ago), the toast is «Записано 25хв» with no key and no link.
- The same toast follows a switch (start on another task), about the timer that was stopped.
  Starting on the task the timer already runs on changes nothing and shows no toast.

## Live

- `timer:started` and `timer:stopped` arrive in the user's personal room, in every tab (`originId`
  is absent): the tab refetches the timer, so a start in one tab shows the chip in the others and a
  stop removes it. The saved entry reaches the open task through `time-entry:created` (existing).
- After a reconnect every open query is refetched (existing), the timer included.

## Toast with a link (shared)

- The toast store can carry a link next to the message: `{ label, href }`. The host renders it as an
  anchor between the message and the close button; a plain click navigates inside the router, a
  click with a modifier key is left to the browser. A message without a link looks as before; the
  next message replaces the link too.

## Not in this change

A timer on a list row or in the task list, a pause, a note on the timer, an elapsed time per person,
the nightly job for forgotten timers (MY-565), a warning that a timer has been running for hours.
