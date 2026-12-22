# Drafts of comments and descriptions

**Goal:** MY-637. Behavior is in `../specs/2026-12-14-my-637-text-drafts.md`.

**Decisions:** none new; `localStorage` goes through `storage` (`ai/rules/style/typescript.md`),
forms stay `<Form>` (`config-driven-forms`).

## Author's answers (issue, 2026-12-14)

1. The key is `atrium.draft.<userId>.<taskId>.<comment|description>`, stored through `storage`,
   debounced about 500 ms.
2. Drafts only for existing tasks: the create dialog has none.
3. «Конфіденційність» (MY-589) does not exist: its issue got a line about the key, and the key is
   described in `ai/rules/security`.
4. A restored draft shows «Відновлено чернетку» and «Скасувати»; a draft goes after send, save and
   «Скасувати»; drafts older than 7 days go at app start; all go on logout; closing the dialog asks
   nothing.

## Choices made in this plan

- **One shared area.** `shared/drafts` holds the draft utils (`readDraft`, `writeDraft`,
  `removeDraft`, `removeAllDrafts`, `removeStaleDrafts`), the hook `useDraft(key)` and `DraftNote`.
  The key is `atrium.draft.<userId>.<name>` (`getDraftKey`); the task feature builds the name
  `<taskId>.<field>`. `auth` (logout) and `main.tsx` (app start) call the clean-up from there
  without knowing tasks.
- **`storage.keys(prefix)`.** The clean-up needs to list keys; the only way to touch `localStorage`
  stays the `storage` helper, so it gets a `keys` method next to `read`, `write` and `remove`.
- **Stored shape.** JSON `{ text, savedAt }`; a zod schema parses the string, so a foreign or
  damaged value reads as no draft and the start clean-up removes it.
- **`useDraft(key)`.** Reads the draft once on mount (a `useState` initialiser: a task dialog
  remounts per task id), returns `restored`, `save(text)` (debounced; an empty text removes),
  `discard()`; the pending write is flushed on unmount. None of them sets state, so a save that
  resolves after unmount can still call `discard`.
- **Comment.** `Form` gets an optional `onChange(values)` (a `watch` subscription in
  `useFormController`), `CommentForm` passes `save`. The note sits above the form; «Скасувати»
  remounts the `Form` with empty values (a `key`).
- **Comment, restore and reset.** `Form` also gets `initialValues` (the first values, the restored
  text) while a reset on success goes to `defaultValues`, so a sent comment empties the field
  without a remount that would drop the focus; «Скасувати» remounts the `Form` and puts the focus
  back in the field.
- **Description.** `useTaskField` accepts a `restoredValue` (the initial held value) and an
  `onSaved` callback and returns `isDirty`; `useSaveTaskField` says whether the save really happened
  (`isSaved`), because a server failure only shows a toast and the draft must survive it.
  `useTaskDescription` wires the draft: restore into the edit mode, `save` on change (the saved text
  is not a draft), `discard` on a real save, on Escape and on «Скасувати».
- **Strict Mode.** `useTaskField` committed the held value in an unmount cleanup, which Strict Mode
  runs once after the first mount and would have saved a restored draft the user never saw. The
  cleanup moves to `useCommitOnUnmount`, which commits in a microtask only if the component did not
  mount again.
- **Clean-up call sites.** `closeSession` (logout and logout-all only) calls `removeAllDrafts`;
  `main.tsx` calls `removeStaleDrafts` before the first render.

## Commits (each with its test, written first and seen red)

1. `docs:` this plan and the spec.
2. `feat:` `shared/drafts` (utils, `storage.keys`, `useDraft`, `DraftNote`) and the clean-up at app
   start and on logout.
3. `feat:` the comment draft (`Form` `onChange` and `initialValues`, `CommentForm`).
4. `feat:` the description draft (`useTaskField`, `useSaveTaskField`, `useCommitOnUnmount`,
   `useTaskDescription`, `TaskDescription`).
5. `docs:` the map, the `localStorage` keys in `ai/rules/security`, `README.md` if it lists
   features.

## Verification

The six checks of `AGENTS.md`; by hand on my own API, database and web server: a comment and a
description written, the dialog closed and reopened, the tab reloaded, a send, «Скасувати», a logout
and the `localStorage` content; desktop and 390 px, keyboard and mouse, both themes.
