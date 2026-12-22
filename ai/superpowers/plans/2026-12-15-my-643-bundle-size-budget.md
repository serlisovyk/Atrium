# Bundle size budget in CI

**Goal:** MY-643. A new heavy dependency stops growing the first screen unnoticed: CI fails in the
branch that caused it. Product behavior does not change, so there is no spec.

**Decisions:** none new. The tool and the budgets are the author's answers below; nothing in
`ai/decisions/` is reversed, and a dev tool in the root `package.json` is not a lasting choice a
future agent would undo.

## Author's answers (issue, 2026-12-15)

1. `size-limit` with the file preset (`@size-limit/file`), devDependencies in the root
   `package.json`, config in the repo.
2. gzip. Budgets: the entry JS chunk and all JS apart, each the current size plus about 10 %.
3. No bundle composition report.

## Measured

After `pnpm build`, in `apps/web/dist/assets/` (gzip level 9, `kB` = 1000 B):

| Group    | Files                                        | Raw     | gzip      |
| -------- | -------------------------------------------- | ------- | --------- |
| Entry JS | `index-*.js` (1 file)                        | 1.52 MB | 469.81 kB |
| All JS   | `*.js` (the entry and the lazy route chunks) | -       | 502.28 kB |
| All CSS  | `*.css`                                      | -       | 19.8 kB   |

## Choices made in this plan

- **Entry chunk address:** Vite emits the entry as `index-<hash>.js` and the lazy route chunks under
  their route names, so the glob `index-*.js` matches only the entry; `index.html` references the
  same file.
- **Budgets** (current + about 10 %, rounded): Entry JS `520 kB`, All JS `550 kB`, All CSS `22 kB`.
  CSS fits the same file naturally, so it gets a line.
- **Config:** `.size-limit.json` in the root, three checks with `path` globs and `"gzip": true`. The
  file preset is the only plugin installed, so no `bundler` option is needed.
- **Script:** `pnpm size` runs `size-limit`. It reads `apps/web/dist/`, so `pnpm build` goes first;
  the script does not build, as the other checks do not. With no built files the glob matches
  nothing and size-limit fails.
- **CI:** one step `pnpm size` right after `pnpm build` in the `check` job. A breach prints the
  check name, how far over the limit it is and exits 1.
- **Raising a budget:** a rule in `ai/rules/scope.md`: a separate line of the commit message with
  its reason.

## Commits

1. `docs:` this plan.
2. `build:` `size-limit`, `@size-limit/file`, `.size-limit.json`, the `size` script.
3. `ci:` the `pnpm size` step.
4. `docs:` the README, `AGENTS.md` (Commands), the maps, the scope rule, the plans index.

## Verification

The whole gate of `AGENTS.md`, then `pnpm size` on the built app. The breach proof is not committed:
`pnpm exec size-limit --limit "400 kB"` fails with the excess named.
