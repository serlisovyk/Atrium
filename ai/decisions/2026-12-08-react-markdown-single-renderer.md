# react-markdown is the single markdown renderer, without raw HTML

Date: 2026-12-08 · Status: accepted

## Context

Task descriptions are markdown, and documents and chat will show markdown too. The text is written
by members and guests and read by others, so what the renderer turns it into is an attack surface.
The editor is markdown-first (`2026-12-04-markdown-first-editor.md`); this record covers only
showing text.

## Decision

- One component, `Markdown` in `apps/web/src/shared/markdown`, renders every markdown text: tasks
  now, documents and chat later. A module does not bring its own renderer.
- It is built on `react-markdown`, which builds React elements and never sets `innerHTML`.
- No `rehype-raw`, no plugin that lets HTML through: a `<script>` or a `<b>` typed in a text shows
  as plain text. A test pins that behaviour.
- Every link opens with `target="_blank"` and `rel="noopener noreferrer"`: `MarkdownLink` is its
  `a`.
- The description field is a plain `textarea` with an Edit / Preview switch (`MarkdownField`); the
  preview is this component.

## Consequences

- Raw HTML in a description is not supported, by design. A feature that needs it (embeds) is a new
  record, with its own sanitising.
- Extra syntax (tables, task lists) arrives as a remark plugin of this one component, in the issue
  that needs it.
- `react-markdown` ships in the main bundle: the cost of showing the first description.

## Rejected

- `marked` or `markdown-it` with `dangerouslySetInnerHTML` and a sanitiser: HTML strings and one
  forgotten sanitiser call away from stored XSS.
- `react-markdown` with `rehype-raw` and `rehype-sanitize`: more moving parts for a feature nobody
  asked for.
- The CodeMirror editor for the description: the editor is the documents module; a task needs a
  textarea.
