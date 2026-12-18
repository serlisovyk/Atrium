# Skills

Repo-local skill playbooks. Plain Markdown: any AI agent reads them directly. Each file has `name` +
`description` frontmatter so it maps to a matching skill entry when a tool supports one. A skill is a
recipe; what must hold is in `ai/rules/`. The other docs are listed in `AGENTS.md`.

A playbook is added when a pattern has been built once and will repeat (an API module, a web feature,
a self-review pass), by the task that repeats or reshapes it, and gets a line here: a link, what the
playbook walks through and when to open it.

A new playbook comes with its wrapper in the same change: `.claude/skills/<name>/SKILL.md` with the
same `name` and `description` as the playbook and a one-line body, ``Read `ai/skills/<name>.md` and
follow it.`` The content stays here; no symlinks (decision
`playbooks-in-ai-skills-wrapped-for-claude-code`).

- [`api-repository.md`](api-repository.md): move the Prisma queries of one API module into a repository, behavior unchanged; open it for a "repository in <domain>" task.
- [`scheduled-job.md`](scheduled-job.md): add a nightly or repeating job to a BullMQ queue; open it for a "scheduled cleanup" or "job" task.
- [`demo-seed-scenario.md`](demo-seed-scenario.md): add the scenario of a module to the demo seed; open it when a module adds data.
- [`web-feature.md`](web-feature.md): a new feature or screen of the web app, from an empty folder
  to a screen checked in the browser; open it for a "new web feature, screen or page" task.
- [`merge.md`](merge.md): merge an approved task branch, or a Dependabot pull request, into `main`
  locally; open it only after the author's approval of that branch.
- [`self-review.md`](self-review.md): read the whole diff of a task branch before it is handed over;
  open it at the self-review step, as a subagent and as the orchestrator.
- [`prisma-migration.md`](prisma-migration.md): change the schema from the model to a migration run
  on an empty and on a seeded database; open it when a task adds a field, a table or an enum value.
- [`api-endpoint.md`](api-endpoint.md): add an endpoint or a module to the API, from the shared
  contract to the manual check; open it for a "new endpoint" or "API module" task.
