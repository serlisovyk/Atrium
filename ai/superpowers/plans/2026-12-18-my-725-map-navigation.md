# The map is navigation only

MY-725. No spec: no observable behavior changes. The author's decisions (final): a new record
`map-is-navigation-only` partly supersedes `rules-and-maps-split-into-folders` (the split into
folders stays; behavior lines leave the map because the map is not their place, not to meet a
limit); the old record gets the status `partly superseded by <file>`, names the replaced point in
its Decision and its index line is marked `(partly superseded)` (`only-decisions-in-force`).

## Why

`ai/map.md` calls itself navigation only, and `ai/rules/docs.md` caps a list item at about 150
characters, yet 44 lines are longer than 200. The web feature maps, `app.md` and `packages.md`
retell behavior (optimistic updates, drafts, toasts, focus): the code and its tests say it, and it
goes stale with every task.

## What changes

1. **Maps** (`ai/map.md`, `ai/map/`): every area becomes tables `folder or module | what is in it`
   (cell at most 80 characters, list item at most 150), plus «where to look for X» where useful.
   - Routes: the map names only the layouts and who may enter; the routes are
     `apps/web/src/app/route-tree.gen.ts`.
   - Endpoints: the OpenAPI document. Model fields: `apps/api/prisma/schema.prisma`.
     `ai/map/api/models.md` (the model owners) stays.
   - Environment variables: `apps/api/.env.sample` already describes each; the index keeps the file,
     not the list.
   - Web features: a table per file of `ai/map/web/features/`; `analytics.md` is merged into
     `views.md`, and `account.md` is new (auth, account, workspaces, members, invites, audit, admin,
     onboarding, privacy, preferences: features the old map did not list).
2. **Facts that leave the maps** are sorted one by one:
   - visible in the code or its tests: dropped;
   - a «why»: an existing decision record already holds it, or a new record is added (accepted
     records are never edited);
   - behavior nobody can read from the code: listed in the report, the author decides.
3. **`ai/rules/docs.md`**: an explicit list of what a map holds and what it does not.
4. **Decisions**: `map-is-navigation-only`, status of `rules-and-maps-split-into-folders` set to
   `partly superseded by` it, the replaced point marked there, one line in the index of
   `ai/decisions/README.md`.

## Commits

1. this plan;
2. `docs:` the rules and the decision record (what a map is);
3. `docs:` the index and the packages map;
4. `docs:` the API maps;
5. `docs:` the web maps.

## Verification

`pnpm format:check`; every relative link in `AGENTS.md`, `CLAUDE.md`, `README.md` and `ai/` (except
`ai/superpowers/`) resolves; no list item over 150 characters and no table cell over 80 in
`ai/map.md` and `ai/map/`; every folder and module of the old maps still has a row (checked by
listing `apps/*/src` folders against the maps).
