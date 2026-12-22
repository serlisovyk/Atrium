# Route preload and task prefetch on hover

**Behavior change (web).** Nothing new is shown; data arrives earlier.

## Links

- Hovering or focusing a link to a workspace, a project, the project's board or list, a task or «Мої
  задачі» loads that page's data before the click. The click then opens the page without a skeleton.
- The data stays in the query cache and is as fresh as any query's: a click after a long pause
  refetches in the background as before. Settings, log, analytics and trash load nothing ahead.
- An error of such a warm-up is not shown: the screen shows its own error state when opened.
- Changing a filter, the sort or the view on an open project page does not wait for a loader.

## Tasks

- Keeping the mouse (or a pen) on a task link of a board card, a list row, the cards of the narrow
  list, the backlog, my tasks or the time report for 150 ms loads the feed, the links and the time
  entries of its dialog once.
- Moving the pointer away earlier, a touch, or a drag in progress loads nothing.
- Data younger than 10 s is not requested again, by a second hover or by the dialog itself; the
  dialog opens at once with the description (already in the project's task list), the feed, the
  links and the time.
- Real-time events and the user's own changes refresh this data as before.
