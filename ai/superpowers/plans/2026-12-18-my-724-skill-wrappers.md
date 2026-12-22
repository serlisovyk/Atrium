# Skill wrappers for Claude Code

**Goal:** MY-724. Claude Code calls a playbook of `ai/skills/` by its `description`, with no one
pointing at the index. No product behavior changes, so there is no spec.

**Decisions:** one new record, `2026-12-18-playbooks-in-ai-skills-wrapped-for-claude-code.md`
(criteria: a convention chosen where an obvious alternative existed, and a rejected one a future
agent would "helpfully" restore).

## Author's answers (issue)

1. Thin wrappers `.claude/skills/<name>/SKILL.md` (2026-12-16): the same `name` and `description`
   frontmatter, a one-line body that tells the agent to read `ai/skills/<name>.md` and follow it.
2. No symlinks: they are unreliable on Windows.
3. Check «a new session sees the skills» (2026-12-18): the executor tries `claude -p` in its
   worktree; if it cannot be done, the author checks by hand after the merge.

## Choices of this plan (not in the issue, stated for review)

- **`.gitignore`:** `.claude/worktrees/` stays and `.claude/settings.local.json` is added, so a
  stray local settings file is not tracked; `.claude/skills/` is tracked by default and a shared
  `.claude/settings.json` would be too.
- **`ai/map.md`:** a new line for `.claude/skills/`; the ignored line also names
  `settings.local.json`.

## Steps (each is a commit)

1. `docs:` this plan.
2. `chore:` the three wrappers, the `.gitignore` rule.
3. `docs:` the rule in `ai/skills/README.md`, the line in `CLAUDE.md`, the line in `ai/map.md`, the
   decision record and its index line.
