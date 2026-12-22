# The api-endpoint skill: one path from the contract to a checked endpoint

**Goal:** MY-731. A new endpoint or module of the API is the most frequent kind of task, and each
time the agent rebuilds its steps from the rules and from other modules, so a part gets lost: the
error responses in OpenAPI, the isolation test, the bus event, the demo seed. A playbook walks the
path once, in order, and links to the rules instead of restating them. Docs only: no code, no spec
(no observable behavior changes).

**Decisions:** none new. The playbook mechanism is `playbooks-in-ai-skills-wrapped-for-claude-code`;
the playbook cites `shared-schema-file-per-resource`, `api-subfeatures-in-the-parent-folder`,
`api-import-order-utils-after-swagger`, `notifications-through-a-queue` and
`task-history-apart-from-audit` where a step depends on them.

## Author's answers (task comment, 2026-12-18)

1. The module to copy is `apps/api/src/modules/saved`: recent and small, the whole path (controller,
   swagger, service, repository, the listener of lost access). The backup is
   `tracker/tasks/comments`.
2. Item 3 of the task is not needed: `ai/rules/api.md` (Responses) already requires the error
   responses in OpenAPI with `ErrorResponseDto`. The playbook links to that rule.
3. The manual check: walk the playbook "on paper" over the endpoints of MY-594
   (`git diff bc179c75..4f7f1dac`) and list what it would miss or where it disagrees with the code.
   Nothing in that code is changed.
4. Merge order of the batch: MY-733 → MY-731 → MY-732; the shared file is `ai/skills/README.md`. The
   migration step names `ai/skills/prisma-migration.md` (MY-733), which lands first.

## Design

- `ai/skills/api-endpoint.md`, the steps in the order of the task: where the route lives, the
  contract in `packages/shared`, the test first, the controller, the OpenAPI decorators, the
  service, the repository, the module and its `index.ts`, the bus event and its listeners, the audit
  or the task history, the demo seed, the docs, the check (the six checks, the manual API check, the
  integration suite, then the self-review).
- Each step names the files to create, the sample to copy and the rule or record that says what must
  hold; it does not repeat the rule. The other playbooks are linked, not retold: `api-repository`
  for the repository, `demo-seed-scenario`, `prisma-migration`, `self-review`.
- Paths in the playbook are code spans, like the other playbooks: the name of `prisma-migration.md`
  does not break the link check before MY-733 is merged.
- The sample's `GET /saved` returns the whole list by its spec; the playbook says a new list is
  paged, so the sample is not copied there.
- The wrapper `.claude/skills/api-endpoint/SKILL.md`: the same `name` and `description`, the body
  that points to the playbook. The description names the request it serves ("a new endpoint, route
  or API module") so Claude Code picks it, and is apart from `api-repository` (a move, behavior
  unchanged).
- `ai/skills/README.md`: one line for the playbook, at the end of the list (MY-733 and MY-732 add
  theirs; the merge order resolves the neighbouring lines).

## Steps (each is a commit)

1. `docs:` this plan.
2. `docs:` the playbook, its wrapper and the index line.

## Verification

`pnpm format:check`; every relative link in `AGENTS.md`, `CLAUDE.md`, the README files and `ai/`
(not `ai/superpowers/`) resolves; the added prose is wrapped at 100 columns, LF, valid UTF-8; the
walk of the playbook over `git diff bc179c75..4f7f1dac` with its findings in the report.
