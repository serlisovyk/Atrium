# Mentions in the web app: autocomplete and rendering

**Goal:** MY-597. Typing `@` in a comment lists the project's people; choosing one writes the
mention of `@atrium/shared`; the one `Markdown` renderer shows it as `@Name`. The behavior is in
`specs/2026-12-18-my-597-mentions-web.md`. It builds on MY-594 (format, parser,
`GET .../projects/:key/members`). No author's questions are open: the issue has no «решить в плане»
items.

**Decisions:** `mentions-keyed-by-id` (format and who reads it), `react-markdown-single-renderer`
(one renderer, no raw HTML), `gfm-in-the-markdown-renderer`, `config-driven-forms` (a field is a
config row). No new record: the shape below follows them.

## Design

- **Display** (`shared/markdown`). A remark plugin `remarkMentions` takes the source of the file and
  `findMentions` (the one parser, code already skipped), finds the `link` node of each mention by
  its source offsets, removes the `@` of the previous text node and marks the link
  `data-mention-id`. `MarkdownLink` renders a marked link as `MarkdownMention`, never an `a`. The
  name comes from `MentionDirectoryContext` (`{ names: ReadonlyMap<id, name>, currentUserId }`, an
  empty directory by default); absent id gives the `markdown.unknownMention` text; the reader's own
  id sets `data-own` for the brighter style. Other `user:` links keep going through the default URL
  transform (the address is dropped). No `rehype-raw`; the existing test of raw HTML stays.
- **Directory** (`features/tasks`). `TaskFeed` wraps its content in `MentionDirectoryContext` built
  from `useMembersQuery(slug)` (the workspace members: they cover everyone who can be mentioned,
  guests included) and the session user. A feed that has no members yet shows unknown names only
  until they arrive; they are a cached query of the same dialog (`useTaskOptions`).
- **Autocomplete** (`shared/forms`, `MarkdownField`). The field reads `MentionSourceContext`
  (`{ candidates, search(query | null) }`: the field says what is typed, the provider holds the
  answer); without the context it is the plain textarea of today. The trigger parse is a pure util
  `findMentionTrigger(text, caret)` (spec first); the keyboard logic and the Floating UI placement
  (`usePopoverPlacement` of `@atrium/ui`, a `popover="manual"` list like `ComboboxField`) are in a
  `useMentionAutocomplete` hook and a `MentionSuggestions` component of the field. A choice writes
  through the native value setter and dispatches `input`, so react-hook-form's registration sees it;
  `Escape` calls `preventDefault` and `stopPropagation` so the dialog stays.
- **Source** (`features/members` + `features/tasks`).
  `membersService.listOfProject(slug, key, query)` and `useProjectMembersQuery(slug, key, query)`
  (key `API_QUERY_KEYS.projectMembers`, `keepPreviousData` so the list does not blink); `TaskFeed`
  provides `MentionSourceContext` from `useMentionSource`, which keeps the typed text in state and
  reads the query. A field outside the feed has no source.
- **Shared contexts live in `shared/mentions`** (`MentionDirectoryContext`, `MentionSourceContext`,
  their types): both the renderer and the field import them; neither imports the other.
- **Demo seed.** `notifications.constants.ts` gets a mention comment of the commenter to the owner
  (the text is built with `formatMention`); `notifications.scenario.ts` posts it after the plain
  comments; the integration spec counts: the owner has a `comment_mention`, the author's commented
  count grows, the total goes from 6 to 7.
- **Help.** `start.md` line 21 of both languages.
- **Docs.** The map rows: `ai/map/web/folders.md` (`shared/mentions`, `shared/markdown` mentions),
  `ai/map/web/features/tasks.md` (the feed provides the contexts), the `Markdown` mention in the web
  `README.md` only if it lists the renderer's syntax.

## Steps (each is a commit)

1. `docs:` this plan and the spec.
2. `feat:` display: `remarkMentions`, `MarkdownMention`, `shared/mentions` directory context, the
   texts; specs first (`@Олена`, unknown id, own mention, code stays raw, escaped `\@`, no HTML),
   then the directory in `TaskFeed` and a feed spec.
3. `feat:` the source: the service method, the query key and the query (service, key and query specs
   first).
4. `feat:` the autocomplete: `findMentionTrigger` spec first; the field spec first (`@Ол` shows
   Олена, `Enter` inserts the mention, `Escape` closes without closing the dialog, arrows, no list
   without a source); then the hook and the component.
5. `feat:` the demo seed: the integration spec first (red), then the constants and the scenario.
6. `docs:` the help text, the map rows; trims if a limit is crossed.

## Verification

The commands under "Verification" in `AGENTS.md`; the API integration suite on my own Postgres and
Redis (the seed changes); the browser at desktop width and 390 px, keyboard only and mouse, light
and dark: type `@` + two letters, arrows, `Enter`, `Escape` inside the dialog, preview, send, the
rendered `@Name` and the own mention, the bell of the owner after `pnpm demo:seed`.
