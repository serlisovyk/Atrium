# Bundle headroom: route chunks that really split

**Goal:** MY-785. The first screen loads only what it needs, and `pnpm size` has real headroom.
Nothing the user sees changes (the screens were already lazy per route), so there is no spec.

## Author's answers (issue, 2026-12-18)

1. Target: at least 30 kB of headroom; no limit is raised.
2. What to load lazily follows from the bundle analysis; numbers before here, after in the report.
3. The metric changes, since `All JS` sums the lazy chunks too: `Entry JS` stays at `520 kB`,
   `All JS` becomes a limit on the other chunks. One limit for all CSS stays.
4. The fix goes into the Vite config, not into a `package.json`. axios is not replaced here (a
   possible follow-up).

## Analysis (sourcemap and a throwaway script that sums minified bytes per module; no new dependency)

The entry `index-*.js` was 1.6 MB (502 kB gzip): every page, every feature, dnd-kit and the markdown
stack. The 40 route chunks were stubs of 0.1 to 0.5 kB. Every component module has an
`import './x.module.css'`, which the bundler must treat as a possible side effect, so it keeps every
module that a feature barrel re-exports, and `autoCodeSplitting` has nothing left to split.

| Check (gzip, `pnpm size`) | Before | Limit |
| ------------------------- | ------ | ----- |
| Entry JS                  | 496.21 | 520   |
| All JS                    | 549.89 | 550   |
| All CSS                   | 22.89  | 24    |

Lazy loading alone cannot give headroom in `All JS`: it is the sum over every chunk, and splitting
costs a little more (one gzip stream of all files is 540 kB against 550 kB summed per file).

## Choices

- **Tell the bundler what has no side effect:** `build.rolldownOptions.treeshake.moduleSideEffects`
  in `apps/web/vite.config.ts`: `.css` and the i18n init file (`shared/i18n/i18n.ts` initialises
  i18next on import) count as side effects, the rest of `apps/web/src` does not. An unused barrel
  re-export is then dropped from the entry and lands in the route chunk that uses it; the route
  files are not edited. A `sideEffects` field in `package.json` was rejected by the author: a build
  setting stays with the build.
- **One CSS file:** `cssCodeSplit: false`. Per-route CSS (50 files) gzips to 34.85 kB, over the 24
  kB limit; one file is smaller than before, as dropped modules take their styles with them.
- **Lazy beyond routes:** after the split the markdown stack (50 kB gzip) and dnd-kit are chunks of
  their own, loaded only by the screens that show markdown or a board; the first screen needs none
  of them, so there are no more cuts. A lazy `Markdown` wrapper would change the synchronous
  rendering of its consumers: a follow-up if needed.
- **Budget:** `Entry JS` `520 kB` (unchanged), `Route JS` (every other chunk, `!index-*` in the
  glob) `360 kB`, `All CSS` `24 kB` (unchanged). No limit is raised.
- **Record:** `ai/decisions/2026-12-18-bundle-budget-entry-and-route-chunks.md`, with the rejected
  alternatives.

## Commits

1. `docs:` this plan.
2. `build:` the Vite config and `.size-limit.json`.
3. `docs:` the decision record, README, maps, self-review, the plans index.

## Verification

The whole gate of `AGENTS.md` and `pnpm size` before and after. In the browser (desktop and 390 px,
keyboard and mouse, both schemes): first load translated, the language switch, login, a board with
drag, a task with markdown, help, admin: every screen renders with its styles and its chunks load;
the production build (`vite preview`) too. The regression guard is `Entry JS` in `pnpm size`.
