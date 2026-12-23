A task is a unit of work in a project. Its number is the project key and a number: WEB-12.

## Creating a task

The "New task" button in the project header or the `C` key on a project page. Only the title is required (up to 200 characters), the other fields are opened by the buttons under it. `Ctrl+Enter` creates the task. A guest does not create tasks, and an archived project takes none.

## Task fields

- Status: a column of the board.
- Assignee: a person of the workspace.
- Priority: no priority, low, medium, high, urgent.
- Deadline: a date.
- Estimate: how long the work takes.
- Points: 1, 2, 3, 5, 8 or 13; this field and the "Sprint" field exist only in projects with sprints turned on.
- Labels: the tags of the project.
- Description in markdown: `- [ ]` items become checkboxes that can be ticked right in the description.

In a task that already exists every field is saved on its own, right after the change.

If someone else changed the title or the description while you were editing it, your text does not silently overwrite theirs: a warning "Someone else changed this task" appears at the field, and your text stays in the field and in the draft. While the warning is on screen, that field is not saved. "Show the new version" puts their text in the field (yours comes back with "Bring my text back"), "Save my version" writes yours. A field you have not changed simply shows the new version.

## Pictures in text

In every markdown field (the description of a task and of a project, a comment, a task template) you can paste a picture from the clipboard (`Ctrl+V`) or drop a file on the field, several at once. PNG, JPEG and WebP up to 5 MB. While a picture uploads, its line stands in the text, and such a text is not saved. A picture dropped on the field does not become an attachment. Pictures from other sites are not loaded and are shown as a link: otherwise that site would see the IP address of everyone who opens the text.

## Estimate

The estimate is written in hours and minutes: `1h 30m` or `1г 30хв`; both forms work in both languages. Hours only (`2h`) or minutes only (`45m`) are fine. The minutes are a multiple of 15, the largest estimate is 40 hours. The list of suggestions holds ready values from 15 minutes to 8 hours.

## Attachments

Under the description of a task is the "Attachments" section. Add files with the "Add files" button or by dropping them on the task window, several at once; each file shows its own progress, and an upload can be cancelled. Closing the window cancels the uploads that have not finished. PNG, JPEG and WebP pictures, PDFs, documents, spreadsheets, presentations, text files, archives, audio and video up to 25 MB fit, at most 20 files on a task. A picture opens large on click, arrows move between the pictures of the task, other files are downloaded. Everyone who sees the task can add a file, guests too; it is removed by whoever added it, the owner, admins and members. In an archived project files are only viewed and downloaded.

## Subtasks

The task window has a "Subtasks" section: type a title and add a subtask. It opens as an ordinary task with a link to its parent. A subtask has no subtasks of its own, there is one level. The progress reads like "2 of 5". Subtasks are added by whoever can edit the task.

## Links

Tasks can be linked: "Blocks", "Blocked by", "Related to", "Duplicate of", "Duplicated by". A task that waits for an unclosed one is marked "Blocked".

## Comments and activity

At the bottom of a task is the "Activity" feed: comments and records of changes (status, assignee, priority, deadline, estimate, labels and others), from the oldest to the newest. Comments are written in markdown by everyone who sees the project, guests too. You can edit or delete your own comment; the owner and admins can also delete other people's. An archived project takes no comments. A comment you have not finished is kept as a draft.

## Deleting a task

The owner and admins delete any task, a member only a task they created, a guest none. A deleted task goes to the trash of the project with its subtasks, and a message with an "Undo" button appears for a few seconds: it puts the task back in its place. The trash opens from the icon next to the project settings. From there a task can be restored (the owner and admins any task, a member the ones they deleted), and the owner and admins can also delete a task for good or empty the trash. A task stays in the trash for 30 days, then a nightly job deletes it for good, with its subtasks, history and comments; the row shows how many days are left. A subtask deleted on its own can be restored only after its parent, if the parent is in the trash too.
