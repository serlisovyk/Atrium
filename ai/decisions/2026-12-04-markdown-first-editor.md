# A markdown-first editor

Date: 2026-12-04 · Status: accepted (not implemented)

## Context

Documents are one of the four modules: a tree of notes with `[[links]]`, backlinks and a graph.
Task descriptions and chat messages are markdown too. The editor could show markdown as text or hide
it behind a rich-text surface.

## Decision

- The editor is markdown-first: the document is markdown text with live preview and code
  highlighting, built on CodeMirror 6.
- Markdown is the format everywhere: documents, task descriptions and chat messages go through one
  renderer.
- A WYSIWYG editor in the block style is a non-goal.

## Consequences

- A document is plain text that can be linked, searched and parsed: `[[links]]`, backlinks and the
  note graph are built on the text.
- Collaborative editing is planned on Yjs with a Hocuspocus server in `apps/collab`, the state in
  PostgreSQL and a markdown snapshot on save: the working choice of the design spec, confirmed by the
  plan of the documents phase.
- Rejected: Tiptap, a WYSIWYG editor (the author's call: the editor is Obsidian-like, markdown as
  text with live preview, not a block editor).
