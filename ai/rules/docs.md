# Docs Rules

Every task starts by reading the docs, so they stay short. The code is the source of **how**; agent
docs answer **where** (`ai/map.md` and `ai/map/`), **what must hold** (`ai/rules/`) and **why**
(`ai/decisions/`). The API contract for clients is the generated OpenAPI document, not a doc.

- **One fact, one home.** Grep before adding a fact; link instead of copying. A doc does not retell
  the code (parameters, response shapes, constants) or another doc. The map names where to look.
- **No history in current docs.** No task numbers, "since MY-...", measurements or check logs: they
  belong to commits, plans, reports and Linear. A rule says what holds now; a decision says why. The
  one exception is a short note on a part a later task will build (a _planned_ mark in the map, a
  temporary exception in a rule): it may name that task (`MY-<n>`), and the task that builds it
  deletes the note.
- **Planned is marked.** A map never presents an unbuilt package, module, endpoint or file as
  existing.
- **No other projects.** A doc never cites or compares with another of the author's projects; a rule
  or a decision stands on its own reasons.
- **Name packages, modules, components and functions, not file paths,** where that is enough: paths
  change, names last.
- **Limits.** The index `ai/map.md`: at most 100 lines and 6 KB; the map of an area in `ai/map/`: at
  most 120 lines and 8 KB, each as stored in git; a list item at most about 150 characters, a table
  cell at most 80. A rules file: about 150 lines. A decision record: about 30 lines. README: Features
  at most 10 one-line items.
- **A rules file or a map that outgrows its limit becomes a folder, not a shorter file.** It splits
  into files by topic along its `##` sections (`ai/rules/<name>/`, `ai/map/<name>/`), with a
  `README.md` holding the introduction and one line per file; the limit applies to each file. A rule
  or a map line is never dropped or reworded to fit a limit (decision `rules-and-maps-split-into-folders`).
- **A task adds a line or two per doc, and trims or splits when a limit is crossed**: in the same
  change, the doc that went over (a rules file or a map is split, as above, never cut).
- **Update only what the change made wrong:** a package, module, folder, endpoint, env variable,
  script or tooling file added, renamed or removed → the map of its area (the index only for a
  package or a repo-level file); a pattern reshaped → the rule; a durable decision → a record
  (criteria in `ai/decisions/README.md`); what a user sees, setup, scripts, env or the structure → a
  short line in `README.md`.
- **Links.** Relative, and kept working: a moved or renamed doc updates every link to it in the same
  change.
- **Language.** Everything in `ai/`, `AGENTS.md`, `CLAUDE.md` and `README.md` is English; Linear
  issues are Russian.
