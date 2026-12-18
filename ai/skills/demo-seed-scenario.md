---
name: demo-seed-scenario
description: Add the scenario of a module to the demo seed. Use when a module adds data and its task must extend `pnpm demo:seed`.
---

# Add a scenario to the demo seed

Rules: `ai/rules/architecture/api.md` (Demo seed), decision `demo-seed-moves-demo-dates-in-one-step`. The pattern to copy:
`apps/api/src/scripts/demo/` (`identity.scenario.ts`, `web-project.scenario.ts` with `demo-projects.utils.ts`). Map: `ai/map/api/folders/`.

1. **Story first.** Decide what the interface should show for the area: every state, role and edge case a screen has
   (empty, long text, many rows, a finished and a running item), told as one story of «Студія «Зерно»» in Ukrainian.
2. **People and workspaces come from the registry.** Read them with `registry.person(key)` and `registry.workspace(key)`;
   never look people up by email. A new person is made in `identity`, a new workspace in `workspaces`.
3. **A file per area:** `<area>.scenario.ts` exports `<area>Scenario` (`{ name, run }`), the data is in
   `<area>.constants.ts`, helpers in `<area>.utils.ts`. Register it in `demo.scenarios.ts` after the scenarios it needs.
4. **Through the services only.** Take a service with `demo.get(Service)` and call it as a controller would, with a
   `WorkspaceContext` from `findDemoContext`. If the service has no method for a step, add a narrow one to the owner
   service (and its repository); the seed has no Prisma of its own except `DemoDatesRepository`.
5. **Past dates.** Call `demo.clock.at(day, hour)` before each step: what the services write until the next call is dated
   by that moment (days before today, in story order, every project in its own order of events). A table the shift does
   not know yet is added to `DEMO_SHIFT_TARGETS` (its scope: workspace, project or task); the `past` scenario shifts once,
   at the end. Dates that are only a column of a row (a due date, a sprint date) are given as values, no shift needed.
6. **Say what to look at.** Give a person a `login` note, `registry.addLink` for a link worth printing and `registry.addProject` for a
   project; the report prints all three.
7. **Test first.** Extend `tests/integration/scripts/demo-seed.integration.spec.ts`: the counts of the new data on an
   empty database, and that the second run and `--reset` still hold. Run it on a throwaway Postgres.
8. **Docs.** The map line of the area, the demo logins of `apps/api/README.md` if a person is added.
