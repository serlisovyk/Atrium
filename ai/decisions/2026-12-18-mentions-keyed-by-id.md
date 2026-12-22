# A mention in a comment names a person by id, and beats the watching notification

Date: 2026-12-18 · Status: accepted

## Context

A comment can call a person into a task with `@name`. Names are not unique and change, so a mention
written by name would point at the wrong person or at nobody after a rename. Several people can also
hear about the same comment: the ones it mentions and the watchers of the task
(`task-watchers-remember-unwatch`).

## Decision

- A mention is `@[Label](user:<uuid>)` in the markdown of the comment: readable as raw text, keyed
  by the id. The label is what the author saw and is never read by the API; the web app shows the
  current name. One parser (`findMentions` in `@atrium/shared`) serves both apps and skips code.
- The API keeps only the ids of people who may open the project and ignores the rest without an
  error, so a comment is never refused for a mention.
- A mentioned person is told with `comment_mention` instead of `task_commented`, never both; they
  watch the task unless they unwatched it by hand, which a mention does not undo, and they are still
  told.
- The mentions travel on their own bus event, `comment.mentioned`, after the people are filtered:
  the comment events carry the whole comment to the project room, and filtered ids do not belong
  there.

## Consequences

- A renamed person is still found; a copied comment keeps its mentions.
- The raw text of a comment shows ids: only the web app, in a later task, renders the names.
- Rejected: mentions by name or by e-mail (not stable, e-mail is private); refusing a comment that
  mentions a stranger (a leaked fact about who is in the workspace); two notifications for one
  comment (the bell would ring twice).
