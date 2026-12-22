# Task template not tied to a tracker

**Goal:** MY-722. The task template names no tracker, and everything about the tracker lives in one
section of `AGENTS.md`. No spec: the behavior of the product does not change. The workflow itself is
not rewritten (MY-729).

## Author's answers (issue, 2026-12-16 and 2026-12-18)

1. The template does not name Linear; everything about the tracker is in one section.
2. The personal skill `linear-tasks` is not in `~/.claude/skills/`: the check that it finds the new
   file is skipped.
3. A short dated decision record about the template not tied to a tracker: yes.

## Design

- `ai/linear-task-template.md` is renamed (`git mv`) to `ai/task-template.md`. It opens with "every
  task follows the structure below, whatever tracker or tool holds it". The metadata paragraph is
  tracker-neutral: project, stage, the status of work not yet started, the area and the type;
  "blocks" only for a real technical dependency, otherwise "related". Sections and checklists stay.
- «Порядок» gets the line «Параллельно с…»: the tasks that touch other files. The orchestrator
  builds a batch from it.
- `AGENTS.md` gets the section "Tracker", the only place that names Linear: project, team, ids,
  labels, milestones, statuses with who sets them and when, the branch name from the task id. The
  "Tasks:" line of "Project" points to it.
- `ai/workflow.md`, `ai/prompts/{task,orchestrator,README}.md`, `ai/rules/docs.md`, `ai/map.md` and
  the rest of `AGENTS.md` say "task" and "tracker" and link to the section; links to the template
  are fixed. The one word "linear" meaning a straight history in `ai/workflow.md` is reworded so a
  grep for the tracker finds only the section.
- `ai/decisions/2026-12-18-task-template-without-a-tracker.md` and its line in the index (Project
  and process).
- `ai/superpowers/` history and the existing decision records are not edited.

## Tasks

1. Plan (this file).
2. Rename and rewrite the template, add the «Параллельно с…» line.
3. The "Tracker" section in `AGENTS.md`; the wording in `AGENTS.md`, `ai/workflow.md`,
   `ai/prompts/`, `ai/rules/docs.md`, `ai/map.md`.
4. The decision record and its index line.

## Checks

`pnpm format:check`; grep for the tracker name in `AGENTS.md`, `CLAUDE.md`, `ai/` outside
`ai/superpowers/` and `ai/decisions/`; every relative link in `AGENTS.md`, `CLAUDE.md`, `README.md`
and `ai/` outside `ai/superpowers/` resolves; limits of `ai/rules/docs.md`.
