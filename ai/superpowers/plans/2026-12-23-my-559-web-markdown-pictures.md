# MY-559: pictures in markdown, the web app

Spec: `ai/superpowers/specs/2026-12-23-my-559-web-markdown-pictures.md`. Decisions that hold:
`pictures-in-texts`, `file-links-signed-by-the-hour`, `uploads-are-confirmed-by-the-api`. A new one
is written: pictures of other sites are not loaded. The API does not change.

## Pieces

- `shared/markdown`: an `img` component and `urlTransform` that lets `atrium-file:` through for
  pictures; a provider that asks the links of a text once (service, queries, `API_QUERY_KEYS`); a
  context with the workspace slug, filled by the workspace layer. Without a slug nothing is asked.
- `shared/picture-insert` (new): the hook over a textarea (paste, drop, placeholders, uploads by
  `uploadFile` of `shared/upload`), its status component and the DOM edit that keeps undo
  (`execCommand` when focused, `setRangeText` otherwise). `MarkdownField` and the description of a
  task use it.
- `shared/utils`: placeholder helpers, used by `useFormController` (a new field error code
  `PICTURE_UPLOADING`), the description save and `useDraft`.
- The window drop zone of attachments leaves images to a field that claimed the event
  (`defaultPrevented`; React capture handlers run before the listeners of the dialog).
- Project forms: `type: 'markdown'`.

Rejected: blocking the save buttons while uploading (needs a shared state between a field and its
form); stripping placeholders on submit (the picture would be lost in silence).

## Commits and checks

1. spec and plan; 2. showing pictures; 3. inserting them; 4. the project description; 5. help;
2. docs. Each with its test first. `pnpm verify`, `pnpm size`, a headless Chrome run over throwaway
   Postgres, Redis and storage at 1280 and 390 px, both schemes.
