# The task template names no tracker

Date: 2026-12-18 · Status: accepted

## Context

The template was written for Linear (team, labels, milestone, "Linear issue"), and the tracker was
named in about twenty-five places across `AGENTS.md`, the workflow, the prompts and the rules.
Changing the tracker would have meant editing all of them.

## Decision

- `ai/task-template.md` describes a task whatever tracker or tool holds it.
- Everything about the tracker (name, project, team, labels, milestones, statuses and who sets them,
  the branch name) lives in one section, "Tracker" in `AGENTS.md`. Other docs say "task" and
  "tracker" and link to it.
- The «Порядок» section of a task has a «Параллельно с…» line: the orchestrator builds a batch from
  it.

## Consequences

- Changing the tracker means rewriting one section and the tools that call it.
- A doc outside "Tracker" that names the tracker is a mistake to fix.
- Rejected: keeping the template under the tracker's name with a note (the name leaks into every
  link and every doc that points to the template).
