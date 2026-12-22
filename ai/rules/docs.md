# Docs Rules

Every task starts by reading the docs, so they stay short. The code is the source of **how**; agent
docs answer **where** (`ai/map.md` and `ai/map/`), **what must hold** (`ai/rules/`) and **why**
(`ai/decisions/`). The API contract for clients is the generated OpenAPI document, not a doc.

- **One fact, one home.** Grep before adding a fact; link instead of copying. A doc does not retell
  the code (parameters, response shapes, constants) or another doc. The map names where to look.
- **No history in current docs.** No task numbers, "since MY-...", measurements or check logs: they
  belong to commits, plans, reports and the tracker. A rule says what holds now; a decision says
  why. The one exception is a short note on a part a later task will build (a _planned_ mark in the
  map, a temporary exception in a rule): it may name that task (`MY-<n>`), and the task that builds
  it deletes the note.
- **Planned is marked.** A map never presents an unbuilt package, module, endpoint or file as
  existing.
- **No other projects.** A doc never cites or compares with another of the author's projects; a rule
  or a decision stands on its own reasons.
- **Name packages, modules, components and functions, not file paths,** where that is enough: paths
  change, names last.
- **A map is navigation only** (decision `map-is-navigation-only`). It holds: a folder or module and
  what is in it (a table, a cell at most 80 characters), the borders between modules, the owner of
  each model, what is planned, what the project deliberately lacks. It does not hold: behavior (the
  code and its tests say it), a reason (a decision), what is generated (routes: `route-tree.gen.ts`,
  endpoints: OpenAPI, model fields: `schema.prisma`, env variables: `.env.sample`), a list of
  exports or props, a retelling of a component or a hook.
- **Limits** (`pnpm docs:check` enforces them in CI: the hard ones fail, a rules file and a decision
  record only warn). The index `ai/map.md`: at most 100 lines and 6 KB; the map of an area in
  `ai/map/`: at most 120 lines and 8 KB, each as stored in git; a list item at most about 150
  characters, a table cell at most 80. A rules file: about 150 lines. A decision record: about 50
  lines. The root `README.md`: at most 200 lines, Features at most 10 one-line items.
- **Width.** Prettier wraps the prose of `ai/`, `AGENTS.md`, `CLAUDE.md` and every `README.md` at
  100 characters; what it cannot break (a heading, a table row, a link, a code span) may be wider.
- **A rules file or a map that outgrows its limit becomes a folder, not a shorter file.** It splits
  into files by topic along its `##` sections (`ai/rules/<name>/`, `ai/map/<name>/`), with a
  `README.md` holding the introduction and one line per file; the limit applies to each file. A rule
  is never dropped or reworded to fit a limit (decision `rules-and-maps-split-into-folders`); a map
  line leaves only when it is not navigation, never to fit a limit.
- **A task adds a line or two per doc, and trims or splits when a limit is crossed**: in the same
  change, the doc that went over (a rules file or a map is split, as above, never cut).
- **Update only what the change made wrong:** a package, module, folder, endpoint, env variable,
  script or tooling file added, renamed or removed → the map of its area (the index only for a
  package or a repo-level file); a pattern reshaped → the rule; a durable decision → a record
  (criteria in `ai/decisions/README.md`); what a user sees, setup, scripts, env or the structure → a
  short line in the README of its area: an app's or a package's own `README.md` for its env, scripts
  and how to run it, the root `README.md` for the overview, the quick start and the root scripts.
- **Links.** Relative, and kept working: a moved or renamed doc updates every link to it in the same
  change.
- **README and map.** A README is for people ("how to run it"), a map for agents ("where it lives");
  a README does not list endpoints (OpenAPI) or folders (the map); it shows the minimal `.env`
  needed to start and leaves the description of each key to `.env.sample`.
- **Language.** Everything in `ai/`, `AGENTS.md`, `CLAUDE.md` and every `README.md` is English;
  tasks are Russian.
