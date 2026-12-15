# Skills

Repo-local skill playbooks. Plain Markdown: any AI agent reads them directly. Each file has `name` +
`description` frontmatter so it maps to a matching skill entry when a tool supports one. A skill is a
recipe; what must hold is in `ai/rules/`. The other docs are listed in `AGENTS.md`.

A playbook is added when a pattern has been built once and will repeat (an API module, a web feature,
a self-review pass), by the task that repeats or reshapes it, and gets a line here: a link, what the
playbook walks through and when to open it.

- [`api-repository.md`](api-repository.md): move the Prisma queries of one API module into a repository, behavior unchanged; open it for a "repository in <domain>" task.
- [`scheduled-job.md`](scheduled-job.md): add a nightly or repeating job to a BullMQ queue; open it for a "scheduled cleanup" or "job" task.
- [`demo-seed-scenario.md`](demo-seed-scenario.md): add the scenario of a module to the demo seed; open it when a module adds data.
