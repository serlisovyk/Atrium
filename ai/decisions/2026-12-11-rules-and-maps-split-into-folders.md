# A rules file or a map over its limit becomes a folder of files by topic

Date: 2026-12-11 · Status: partly superseded by 2026-12-18-map-is-navigation-only.md

## Context

`ai/rules/docs.md` limits a rules file to about 150 lines and a map of an area to 120 lines and 8 KB. The
rules for style, architecture, react, testing and security grew past it or next to it, and so did the web
map. The only way to fit was to cut rules, and a cut rule is a rule an agent no longer follows.

## Decision

- A rules file or a map that outgrows its limit is not cut. It becomes a folder (`ai/rules/<name>/`,
  `ai/map/<name>/`) of files by topic, each within the limit, along the existing `##` sections.
  Replaced by `map-is-navigation-only`: a map is not split to keep a line that is not navigation;
  that line leaves the map. A rules file is never cut.
- The folder has a `README.md` with the introduction of the old file and one line for each file. A link to
  the whole area points to the folder.
- The limit applies to each file of the folder, not to the folder. The rules move word for word.
- A file that is still within its limit stays one file: a split is made when the limit is crossed.

## Consequences

- An agent opens the `README.md` and the file of its topic, not a long file with all of the topics.
- A rule is never dropped or shortened to fit a limit; the cost is more files and more links.
- Rejected: raising the limit (the files regrow into the same problem), cutting wording to fit (it changes
  rules without a decision), one folder level deeper by topic (no file needs it).
