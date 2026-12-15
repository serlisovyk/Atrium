---
name: demo-seed-scenario
description: Add the scenario of a module to the demo seed. Use when a module adds data and its task must extend `pnpm demo:seed`.
---

# Add a scenario to the demo seed

Rules: `ai/rules/architecture/api.md` (Demo seed), decision `demo-seed-through-services`. The pattern to copy:
`apps/api/src/scripts/demo/` (`identity.scenario.ts`, `workspaces.scenario.ts`). Map: `ai/map/api/folders/`.

1. **Story first.** Decide what the interface should show for the area: every state, role and edge case a screen has
   (empty, long text, many rows, a finished and a running item), told as one story of «Студія «Зерно»» in Ukrainian.
2. **People and workspaces come from the registry.** Read them with `registry.person(key)` and `registry.workspace(key)`;
   never look people up by email. A new person is made in `identity`, a new workspace in `workspaces`.
3. **A file per area:** `<area>.scenario.ts` exports `<area>Scenario` (`{ name, run }`), the data is in
   `<area>.constants.ts`, helpers in `<area>.utils.ts`. Register it in `demo.scenarios.ts` after the scenarios it needs.
4. **Through the services only.** Take a service with `demo.get(Service)` and call it as a controller would, with a
   `WorkspaceContext` from `findDemoContext`. If the service has no method for a step, add a narrow one to the owner
   service (and its repository); the seed has no Prisma of its own except `DemoDatesRepository`.
5. **Past dates** go through `DemoDatesRepository` with a new narrow method there; do not shift what is append-only.
6. **Say what to look at.** Give a person a `login` note, or `registry.addLink` for a link worth printing; the report
   prints both.
7. **Test first.** Extend `tests/integration/scripts/demo-seed.integration.spec.ts`: the counts of the new data on an
   empty database, and that the second run and `--reset` still hold. Run it on a throwaway Postgres.
8. **Docs.** The map line of the area, the demo logins of the README if a person is added.
