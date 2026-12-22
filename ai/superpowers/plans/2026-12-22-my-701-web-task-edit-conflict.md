# Web: task edit conflict

**Goal:** MY-701. The API answers `409 TASK_EDIT_CONFLICT` to a stale edit (MY-698, decision
`task-edit-conflict-by-updated-at`); the task dialog must say so at the field and keep the text.
Spec: `ai/superpowers/specs/2026-12-22-my-701-web-task-edit-conflict.md`.

## Author's answers (2026-12-22), final

- The version is sent only for the title and the description.
- «Зберегти мою версію» repeats with the `updatedAt` of the `409` body, not
  without a version.
- While the warning is on screen the autosave of that field stands still.

## Open points, taken here

- **Which version is sent.** The caller passes what the person saw: the text the edit started from
  and the `updatedAt` then. At send time, if the task in the cache still holds that text, the newest
  `updatedAt` goes, else the old one. A move or an own save of another field does not give a false
  `409`; a changed text still does. «Зберегти мою версію» is the same rule with
  the text and `updatedAt` of the `409`, so it sends exactly that version unless only other things
  moved since.
- **Order of saves.** A mutation `scope` per project in `useUpdateTaskMutation`. A save with a
  version picks it and patches the cache inside `mutationFn`, which runs when its turn comes;
  `onMutate` runs before the wait and would read a task the previous answer has not reached.
- **A held field** remembers the text on its way (`sent`): it is the base of the next save.
- **Drafts** keep the base text and version, else a draft restored after a conflict would be saved
  over the other text by closing the dialog.
- **Getting the text back** after «Показати нову версію»: a note with a button.
  The draft alone is reachable only by reopening the dialog, and the next keystroke replaces it.

## Changes

- `shared/drafts`: `useDraft` saves and restores an optional base `{ text, updatedAt }`.
- `features/tasks`: the `409` body schema and its reader; `replaceTask` and the version utility; the
  mutation; `useSaveTaskField` returns the conflict; `useTaskField` holds the conflict and the two
  actions; `useTaskTextField` adds the draft, used by the title and the description; components for
  the warning and the note; the title gets a draft.
- Texts in `uk` and `en`; the help section of tasks in both languages.
- The `tasks` stub answers `409` to a stale `expectedUpdatedAt`; specs that list request bodies now
  list the version too.

## Steps

1. Drafts base: spec red, then code.
2. Conflict: specs red (the warning and the kept text; both actions; a third edit; two quick saves;
   a conflict on one field with unsaved text in the other; an untouched field follows realtime; a
   restored stale draft), then the code.
3. Docs (`docs:`): the forms rule, the tasks map, the help is code.
4. Checks: `pnpm verify`; two sessions in the browser on API 3701 and web 5701 (desktop and 390 px,
   keyboard and mouse, both schemes); the definition of done and the self-review.
