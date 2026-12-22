# GitHub-flavoured markdown in the one renderer, with task items as checkboxes

Date: 2026-12-14 · Status: accepted

## Context

A step list in a task description was plain text: `react-markdown` ran without `remark-gfm`, so
`- [ ] step` and tables did not render, and ticking a step meant editing the whole description. The
renderer is the one of `2026-12-08-react-markdown-single-renderer.md`, which expected extra syntax
as a remark plugin.

## Decision

- `remark-gfm` runs in `Markdown` (`shared/markdown`), so every markdown text of the app gets task
  items, tables, strikethrough and autolinks. Raw HTML stays off: no `rehype-raw`, a test still pins
  it.
- A task item is a checkbox, `disabled` unless the caller passes `onChange`. A click hands
  `onChange` the source with exactly that item's marker flipped; the item is found by its source
  offset, which `react-markdown` gives the list item, never by counting, so identical lines, nesting
  and code blocks cannot shift it.
- The task description passes `onChange` only to someone who may change the task and saves it with
  the ordinary task `PATCH`, optimistic with rollback and a toast. It flips the item in the latest
  description of the query cache; with two people toggling at once the last write wins, and the API
  does not change. Comments and every other text stay read-only.

## Consequences

- Tables, `~~strike~~` and bare addresses render in comments and descriptions that already exist.
- No «3/5» progress counter on the board card.
- A future editor or document that renders markdown gets the same checkboxes through the same
  component.

## Rejected

- A server-side step list (a table of subtasks in place of markdown): a second model for what a
  description already holds, and subtasks exist.
- Comparing with the text the dialog opened with and retrying on a conflict: the cache is kept fresh
  by the realtime events, so the extra round trip protects almost nothing.
