# Search highlight

Spec for MY-475: the admin users search marks the matches.

## Behavior

- With a search term in the admin users list, every case-insensitive occurrence of the term in a
  user's name and in their email is shown on a yellow background; the text keeps its own colour.
  Searching `ada` marks `Ada` in the name and `ada` in the email.
- Several occurrences in one text are all marked. Cyrillic matches regardless of case.
- The term is literal text: `.`, `+`, `(` and other regular expression characters match
  themselves and never break the screen (`a+b` marks `a+b`, not `aab`).
- No term, or a term of spaces only, marks nothing: the text is shown as is.
- The mark is readable in the light and the dark scheme (text on it at least 4.5:1).
- Only the name and the email are marked: not the dates, the ban reason or the buttons.
