# The map is navigation only

Date: 2026-12-18 · Status: accepted

## Context

The web feature maps, `app.md` and `packages.md` had paragraphs of 1000 characters retelling
behavior: optimistic updates, drafts, toasts, focus. The code and its tests already say it, it went
stale with every task, and an agent read it all before every task.

## Decision

- A map holds only where things live: a folder or module and what is in it, the borders between
  modules, the owner of each model, what is planned and what the project lacks
  (`ai/rules/docs.md` lists it).
- Behavior is not a map line: it is read from the code and its tests; a reason is a decision record;
  behavior that needs a description is a spec.
- What is generated is linked, not copied: routes (`route-tree.gen.ts`), endpoints (OpenAPI), model
  fields (`schema.prisma`), env variables (`.env.sample`).
- Replaces one point of `rules-and-maps-split-into-folders`: a map line is dropped when it is not
  navigation, not to meet a limit. The split into folders and the rule that a rule is never cut
  stay in force.

## Consequences

- A map is short and rarely stale; a task edits it only when a folder, module or border changes.
- A fact that is neither in the code nor a reason has no home in the maps: the author decides.
- Rejected: keeping behavior paragraphs under a higher item limit (the maps regrow), moving them
  unchanged into specs (a spec describes a task, not the state of the app).
