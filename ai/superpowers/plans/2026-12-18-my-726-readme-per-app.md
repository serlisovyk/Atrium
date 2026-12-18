# README per app, the root README as an overview

MY-726. No spec: no observable behavior changes. The author's decisions (final, 2026-12-18): no
`repo-readme-style` skill, the style stays that of the current `README.md` (emoji headings, short
sections); `packages/ui` and `packages/shared` get short READMEs (20 to 40 lines: what it is, how an
app uses it, scripts); `apps/api/README.md` has no endpoint list and no list of groups, only the
links to `/docs` and `/openapi.json`; the table of the root scripts stays in the root `README.md`
(`AGENTS.md`, "Verification", points there), an app's own scripts go to its README; no
`CONTRIBUTING.md`.

## Why

The root `README.md` has 754 lines and drifts from the code: it says the modules are planned though
the tracker is built; about 300 lines of endpoints repeat OpenAPI (`ai/rules/docs.md`: the contract
is the generated document); the folder tree repeats the maps; 44 feature lines retell behavior.
GitHub shows the README of every folder, so an app is better described next to its code.

## What changes

1. **Root `README.md`**, at most 200 lines: what Atrium is, at most 10 feature items, the stack, the
   quick start, the structure on two levels, the table of the root scripts, CI, and the links to the
   app READMEs, to Swagger `/docs` and to `AGENTS.md`. The stale sentence about planned modules
   goes.
2. **`apps/api/README.md`**: env and its validation, Docker and migrations, the scripts of the API
   (start, the console scripts, the demo seed with its logins, integration tests, coverage),
   production behind one origin, the real-time connection, the error envelope, logs and the request
   id, the background jobs. Endpoints: links only.
3. **`apps/web/README.md`**: scripts, env and the proxy, the `/dev/ui` showcase, languages, the
   public assets, the Playwright scenarios and how to run them.
4. **`packages/ui/README.md`, `packages/shared/README.md`**: 20 to 40 lines each.
5. **Boundary**: a README is for people ("how to run"), a map for agents ("where it lives"). Lines
   about the README in `ai/rules/docs.md`, `ai/rules/definition-of-done.md` and
   `ai/task-template.md` say "the README of its area"; the README line of `ai/map.md` names the app
   READMEs; the pointer in `AGENTS.md` "Verification" says where the scripts are; the demo-seed
   playbook says where the logins are.

## Where each fact goes

Every fact of the old README lands in exactly one place, sorted section by section:

- setup, scripts, env, Docker, production, jobs, logs, error envelope, real-time: the README of the
  app that owns it, the root scripts table and CI in the root README;
- endpoints, request and response bodies, limits and status codes of a route: OpenAPI, which the
  code generates; error and event names: `packages/shared`; folders: the maps; keys of the env:
  `.env.sample`; rules and reasons: `ai/rules/`, `ai/decisions/`;
- behavior of a screen or a module: the code, its tests and the in-app help (`/help`); the root
  README keeps at most 10 one-line features;
- stale lines are dropped and named in the report.

The move table, section by section, goes in the report.

## Commits

1. this plan;
2. `docs:` the READMEs of `packages/ui` and `packages/shared`;
3. `docs:` `apps/api/README.md` and `apps/web/README.md`;
4. `docs:` the root README as an overview;
5. `docs:` the lines about the README in `ai/` and `AGENTS.md`.

## Verification

`pnpm format:check`; every relative link in every README, `AGENTS.md`, `CLAUDE.md` and `ai/` (except
`ai/superpowers/`) resolves; the root README has at most 200 lines; the quick-start commands are
read against the `package.json` scripts, `.env.sample` files and `docker-compose.dev.yml`; a fact
search over the old README (key names, ports, script names, env keys) finds each one in its new
home.
