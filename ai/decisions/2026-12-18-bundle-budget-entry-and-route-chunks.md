# The web budget measures the entry and the route chunks apart

Date: 2026-12-18 · Status: partly superseded by `2026-12-23-route-js-budget-400-kb.md`

## Context

Every component imports its own CSS, which a bundler must treat as a possible side effect, so it
kept whatever a feature barrel re-exports. The route files import small helpers from those barrels,
hence the entry chunk held every page, dnd-kit and the markdown stack (1.6 MB, 502 kB gzip) while
the route chunks were empty stubs. `All JS` sums every chunk, lazy ones included, so lazy loading
could not give it headroom: 549.9 of 550 kB.

## Decision

- `build.rolldownOptions.treeshake.moduleSideEffects` in `apps/web/vite.config.ts`: styles and the
  i18n init (`shared/i18n/i18n.ts`, it initialises i18next on import) have a side effect, the rest
  of `apps/web/src` has none. The pages and features then leave the entry for the route chunks that
  use them. A new module with a real side effect on import is added to that list.
- `cssCodeSplit: false`: one CSS file; per-chunk files gzip worse and went over the limit.
- `.size-limit.json`: `Entry JS` (every visit loads it) stays at 520 kB, `Route JS` (every other
  chunk) replaces `All JS`, `All CSS` is unchanged. A limit is raised only as `ai/rules/scope.md`
  says.

## Consequences

- Entry 496 to 266 kB, the other chunks 324 kB with a limit of 360 kB, CSS 22.9 to 19.1 kB: real
  headroom on each.
- The entry limit is far above its size; tightening it is the author's call.
- Rejected: a `sideEffects` field in `package.json` (a build setting stays in the build config);
  keeping `All JS` and cutting code (only dropping a dependency, such as axios for `fetch`, lowers a
  sum of chunks); moving the route helpers into `utils` imports by hand (leaves the shared barrels
  pulling whole features).
