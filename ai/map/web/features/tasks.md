# Map: web app, tasks

| Feature folder / part | Holds                                                           |
| --------------------- | --------------------------------------------------------------- |
| `features/tasks`      | the create dialog (`CreateTaskButton`), its store, task queries |
| `features/tasks`      | the task dialog (`TaskDialog`): properties, description, feed   |
| `features/tasks`      | subtasks, task labels, comments (`CommentForm`), `TaskFeed`     |
| `features/tasks`      | task time (`TaskTime`), task links (`TaskLinks`), `TaskLink`    |
| `features/tasks`      | the timer: `TimerChip`, `TimerStopButton`, `TaskTimerButton`    |
| `features/tasks`      | attachments (`TaskAttachmentsSection`, block in its own chunk)  |
| `features/watching`   | `WatchTaskButton` and its mutation                              |

- The task dialog renders in the `Outlet` of the project page, at `projects/$key/tasks/$number`.
- What a role may do on a task: `getTaskAccess`; on time and links: `getTimeAccess`,
  `getLinkAccess`.
- `TaskFeed` provides the mention contexts of `shared/mentions` from `features/members`.
- Drafts of a comment, a title and a description: `useTaskDraft` over `shared/drafts`.
- Attachments: drop on the whole dialog (`listenFileDrop`), queue over `uploadFile`
  (`useAttachmentUploads`), list fetched again before links expire.
- A picture pasted or dropped on the description goes into its text (`shared/picture-insert`); the
  drop zone of attachments takes the other files.
- An edit conflict of the title or description: `useTaskTextField`, `TaskEditConflict`.
