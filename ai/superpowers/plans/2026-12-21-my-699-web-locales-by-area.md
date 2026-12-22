# Web: translations by area

**Goal:** MY-699. `uk.ts` (1516 lines) and `en.ts` (1498) hold every text of the interface, so each
feature edits the same two files, parallel branches conflict there and a review drowns in the diff.
Each language becomes a folder with one file per area. A mechanical move: keys, `t()` calls and the
rendered texts do not change. No spec (no observable behavior changes).

## Author's answers (2026-12-21, final)

- One top-level key is one area file; the small shared keys go to `common.ts`.
- No i18next namespaces, no lazy loading: one namespace, the same nested object.
- The move stays inside `apps/web/src/shared/i18n`; the task runs in one batch with MY-779 and
  MY-595 (API only), an exception to "a file move goes alone".

## Decisions of the plan

1. **Layout:** `locales/uk/<area>.ts`, `locales/en/<area>.ts` and `locales/uk/index.ts`,
   `locales/en/index.ts`; `locales/index.ts` still exports `en` and `uk`, so no importer changes.
   `locales/uk.ts` and `locales/en.ts` are removed.
2. **Files:** the file name is the top-level key in kebab-case (`taskTemplates` →
   `task-templates.ts`, `passwordReset` → `password-reset.ts`), exporting that key as a named const.
   The 43 top-level keys make 40 files per language: one key per file, except that `common.ts` holds
   the small cross-cutting keys `common`, `markdown`, `invalidLink`, `notFound` and `errorPage`
   (each 3 to 27 lines). `tasks` is the largest, ~205 lines, within the "~200" of the task: it is
   not split, as one key is one file.
3. **Types:** an area of `uk` is `export const x = {...} as const`; `uk/index.ts` collects them in
   `export const uk = {...} as const` in the old key order. An area of `en` is
   `export const x = {...} as const satisfies LocaleShape<typeof ukX>` (imported as a type from
   `../uk/<area>`), so a key missing in `en` fails `pnpm typecheck` in the file of its area;
   `en/index.ts` keeps `satisfies LocaleShape<typeof uk>` on the whole object. `i18next.d.ts` is
   unchanged: it still derives the keys from `typeof uk` of `./locales`.
4. **Move:** done by a throwaway script that cuts the current blocks by their top-level key (not
   committed), so the lines of a text are moved, never retyped; the diff is checked to hold the same
   lines, only relocated (a sorted line comparison of old and new files).
5. **Docs:** `ai/rules/i18n.md` ("Keys"): the locale is a folder per language, a new text goes to
   the file of its area (a new feature adds a file in both languages and a line in both indexes);
   `ai/map/web/folders.md`: the `shared/i18n/` row; the plan index line.
6. **Bundle:** the module graph is the same single chunk, so no change is expected; `pnpm size` is
   run to confirm.

## Verification

- The existing tests on keys and on `uk`/`en` parity pass unchanged; `pnpm verify`; `pnpm size`.
- A negative check: a key deleted from an `en` area file fails
  `pnpm --filter @atrium/web typecheck`.
- In the browser: desktop and 390 px, keyboard and mouse, both schemes, `uk` and `en`; screens
  compared with the texts of `main` by a script that dumps both resolved objects and diffs them.

## Steps

1. This plan and its index line, one commit.
2. `refactor:` split `uk` and `en` into area files (one commit, so the tree always builds).
3. `docs:` the rule and the map.
4. `pnpm verify` once, the browser check, definition of done, self-review.
