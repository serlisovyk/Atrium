# Playbooks live in `ai/skills/`, Claude Code reaches them through thin wrappers

Date: 2026-12-18 · Status: accepted

## Context

The playbooks are plain Markdown any agent reads (`ai/skills/`). Claude Code starts a skill by
itself, from its `description`, only when the skill sits in `.claude/skills/<name>/SKILL.md`;
otherwise an agent finds a playbook only after reading the index.

## Decision

- The content stays in `ai/skills/<name>.md`, the one home.
- Each playbook has a wrapper `.claude/skills/<name>/SKILL.md`: the same `name` and `description`
  frontmatter and a one-line body that tells the agent to read the playbook and follow it. A new
  playbook comes with its wrapper.
- `.claude/skills/` is in git; `.claude/worktrees/` and `.claude/settings.local.json` stay ignored.

## Consequences

- Other agents are unaffected: they read `ai/skills/` as before.
- The `description` is written twice and must stay equal; the wrapper rule in `ai/skills/README.md`
  keeps them together.
- Rejected: symlinks from `.claude/skills/` to the playbooks (unreliable on Windows); moving the
  playbooks into `.claude/skills/` (hides them from agents of other tools); copying the full text
  (two homes for one fact).
