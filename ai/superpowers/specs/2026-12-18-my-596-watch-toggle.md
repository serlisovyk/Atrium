# Watching a task in the web app: the «Стежити» button

Spec for MY-596: a person turns watching of a task on and off from its dialog. It reads the API of
MY-593 as it is (`specs/2026-12-17-my-593-task-watchers.md`); the API is not changed.

## The button

- A ghost button with an eye icon, a text and the number of watchers, in the header of the task
  dialog (after the link to the parent task, before the star). It shows for every role that can open
  the task: a member, a guest of the task's project, and in an archived project too: watching is the
  person's own setting, not a change of the task.
- It has `aria-pressed` (`true` when the person watches). Its text and its name say what a press
  does: «Стежити» when the person is not watching, «Не стежити» when they are. The icon shows the
  state: `Eye` while watching, `EyeOff` while not.
- The number is `watcherCount`, shown after the text when it is above zero. The name then carries it
  with the right plural form («Стежити, 2 спостерігачі», «Watch, 1 watcher»), so a screen reader
  hears what the eye shows.
- The state is `isWatching` and `watcherCount` of the task (the task list the dialog reads). A press
  flips it at once: `isWatching` inverts and `watcherCount` changes by one (never below zero); the
  request is `PUT` or `DELETE` of `.../projects/:key/tasks/:number/watch`.
- If the request fails, the button and the number go back and a toast says «Не вдалося почати
  стежити» or «Не вдалося припинити стежити».
- After a success the tasks of the project refresh, so the number the server counted replaces the
  guess and every other view agrees; after a reload the state is the same, because it comes from the
  server.
- Keyboard: `Tab` reaches it, `Enter` and `Space` press it. The dialog still opens on its first
  control as before.
- At 390 px the text may drop away and leave the eye and the number; the name stays.

## Not in this task

A list of the watchers, adding someone else, watching from the board card, the list row or the
search results, a socket event for the watch state, the notification settings (MY-595).
