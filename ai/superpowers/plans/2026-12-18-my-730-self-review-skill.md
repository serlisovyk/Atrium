# The self-review skill: one checklist for a subagent and the orchestrator

**Goal:** MY-730. Step 10 of `ai/workflow.md` only says "read the diff against the rules". The
review of the author keeps finding what no rule states directly: an event with no cache invalidation
on the web, an endpoint never called by hand, a screen not seen at 390 px or in the dark scheme. A
playbook lists those once, and the workflow and both prompts link to it instead of holding a list of
their own. Docs only: no code, no spec (no observable behavior changes).

**Decisions:** none new. The playbook mechanism is `playbooks-in-ai-skills-wrapped-for-claude-code`.

## Author's answers (task comment, 2026-12-18)

1. The skill is named `self-review`: `ai/skills/self-review.md` and
   `.claude/skills/self-review/SKILL.md`, so it is not confused with the built-in `code-review` and
   `review-pr`.
2. The manual check: the skill is run on the merged diff of MY-594 (`git diff bc179c75..4f7f1dac`);
   the findings go into the report and the orchestrator compares them with its own review. Nothing
   in that code is fixed.

## Design

- The playbook does not repeat a rule. Step 1 walks `ai/rules/definition-of-done.md` and the rules
  of the touched areas; the rest lists only what the rules do not catch, each point with where to
  look in the diff: isolation (a stranger's record answers `404`, a test says so), real-time (event
  after the commit, the web invalidates the right `API_QUERY_KEYS` key, lost access closes the
  room), OpenAPI responses and the error envelope, error codes in both languages, the three states
  of a screen, keyboard and focus, i18n and help in both languages and the tab title, the demo seed,
  a migration on data, the API import order and owner services, the bundle budget, scope, docs
  drift.
- "Gaps of the check": a green build with an endpoint never called by hand, a UI not opened at 390
  px or in the dark scheme, an API change with no integration suite run.
- "How to report": what was checked, what was found, what was fixed (a fixup into the old commit) or
  why it stays.
- `ai/workflow.md` step 10, `ai/prompts/task.md` and the review section of
  `ai/prompts/orchestrator.md` link to the playbook; `ai/skills/README.md` gets its line. The i18n
  rule is named generically ("the i18n rule of `ai/rules/`"): it lands with MY-728.

## Steps (each is a commit)

1. This plan.
2. `docs:` the playbook, its wrapper and the index line.
3. `docs:` the links from the workflow and the prompts.

## Verification

`pnpm format:check`; every relative link in `AGENTS.md`, `CLAUDE.md`, `README.md` and `ai/` (not
`ai/superpowers/`) resolves; the width of the added lines (at most 100 columns); `ai/workflow.md` at
most 80 lines; a run of the skill on `git diff bc179c75..4f7f1dac` with the findings in the report.
