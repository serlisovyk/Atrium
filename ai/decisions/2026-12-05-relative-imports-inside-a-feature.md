# Relative imports inside a feature

Date: 2026-12-05 · Status: accepted

## Context

Every import was an alias, also between neighbours: `@ui/components/menu/menu.module.css` from a file
in the same folder tree. The author found such paths noisy: a long prefix hides that the file is a
neighbour, and moving a folder rewrites the imports of its own files.

## Decision

- Inside one feature, one area of `shared/`, one layer of `app/` or `packages/ui`, an import is
  relative and goes up at most two levels (`./`, `../`, `../../`); styles are `./name.module.css`.
- Across features, layers or `shared/` areas, or deeper than two levels, an alias or a package name.
- Import order: packages, `@atrium/*`, aliases, relative parents, `./` siblings, styles.

## Consequences

- A folder moves with its imports intact; an alias in a file means it crosses a boundary.
- Rejected: aliases everywhere (the noise above, and it hides which imports cross a boundary).
- Rejected: relative imports at any depth (`../../../..` is unreadable; deeper than two levels the
  alias is the clearer path).
- Reviewed by hand: nothing enforces it (`ai/rules/style.md`).
