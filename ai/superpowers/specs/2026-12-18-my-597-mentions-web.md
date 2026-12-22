# Mentions in the web app: the autocomplete and how they show

Spec for MY-597. It reads the API of MY-594 as it is (`specs/2026-12-18-my-594-comment-mentions.md`,
decision `mentions-keyed-by-id`); the API is not changed, only the demo seed gets a mention.

## Typing a mention

- Where: the markdown field of a comment, the new one and the edited one (not the description or
  other markdown fields: the API reads mentions only in comments).
- A trigger is an `@` at the start of the text or after a space, a line break or `(`, followed by
  what the person has typed up to the caret: no line break, no `@`, `[` or `]`, not starting with a
  space. Spaces inside are allowed, names have them.
- The list of people: `GET .../projects/:key/members?query=<typed>`: those who may open the project.
  It shows as soon as there is at least one person; with none (or while the first answer is pending)
  nothing shows, and the keys work as they do without it.
- The list is a `role="listbox"` placed under the field with Floating UI; each person is an `option`
  with the name and the e-mail under it. The textarea stays a text box and gets
  `aria-autocomplete="list"`, `aria-controls` (while the list is open) and `aria-activedescendant`
  (the active option). The first person is active.
- Keys while the list is open: `ArrowDown` / `ArrowUp` move (wrapping), `Enter` or `Tab` choose,
  `Escape` closes the list and does not close the dialog the field is in. A click on a person
  chooses too and keeps the focus in the field. The list closes when the field loses focus, when the
  caret leaves the trigger or when the text is sent.
- Choosing replaces `@<typed>` with the mention `formatMention(userId, name)` of `@atrium/shared`
  and a space after it, puts the caret after the space and tells the form the text changed (the
  draft saves, the counter and the validation run).
- A closed list can be opened again only by typing: after `Escape` it stays shut until the typed
  name changes.

## Showing a mention

- The one `Markdown` renderer shows a mention that `findMentions` finds as `@Name` in a chip-like
  inline span with its own style: the accent text on a soft accent background. The name is the
  person's current name from the directory of the workspace members (not the label in the text); the
  `@` of the source is not shown twice.
- The mention of the reader themselves is brighter: a stronger accent background.
- A person who is not in the directory (removed, deleted, or a made-up id) shows as `@невідомий` /
  `@unknown`; the label in the text is never shown.
- A `user:` link that is not a mention (no `@`, escaped `\@`, in code) stays what the renderer made
  of it before: a link with an empty address, shown as its text. Mentions in code blocks and inline
  code stay raw text.
- No raw HTML: the renderer keeps building React elements; the mention is a `span`, never a link.
- Where the directory is provided: the task feed (comments and their editor and preview). Another
  markdown text has no directory, so a mention written there shows as `@невідомий`.
- The preview of the Edit / Preview switch in the comment field shows mentions the same way.

## Texts and help

- `uk` and `en`: the label of the list, the name of an unknown person, in `forms.markdown` /
  `markdown`.
- The help section «Початок» (`start.md`, both languages) names a mention among the reasons for a
  notification and says how to type one.

## Demo seed

- In the notifications story of the demo, the backend developer's last comment mentions the owner:
  the bell of the owner shows a `comment_mention` instead of a third commented count.

## Not in this task

Mentions in the description or in chat, a mention of a group (`@all`), the caret-anchored list (the
list sits under the field), a notification setting for mentions (MY-595), mentions in search results
or notification texts.
