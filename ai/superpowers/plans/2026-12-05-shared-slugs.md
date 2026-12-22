# Shared slugs: `toSlug` in `packages/shared`

**Goal:** MY-442: the slug format and the transliteration move from `modules/workspaces` of the API
into a `slugs` topic of `packages/shared`, so other entities and the web app (the address preview of
MY-419) reuse one `toSlug`. A refactor: no behavior change, so no spec. Rules and reasons: decision
`workspace-slugs` (unchanged, still true).

## Author's decisions (final, in the issue)

- `slugs` holds the format (`SLUG_MIN_LENGTH`, `SLUG_MAX_LENGTH`, `SLUG_PATTERN`, `slugSchema`), the
  transliteration tables and patterns, and `toSlug(text)`.
- `toSlug` transliterates, joins with hyphens, cuts to `SLUG_MAX_LENGTH` without a trailing hyphen;
  a result shorter than `SLUG_MIN_LENGTH` is an empty string. The fallback `workspace` stays with
  the caller.
- `modules/workspaces` keeps only its own: `DEFAULT_SLUG`, the attempts, the `-2`, `-3` suffix
  (`toSlugCandidate`), the `409` message, `WORKSPACE_SELECT`; `toSlugBase` is
  `toSlug(name) || DEFAULT_SLUG`.

## Findings

- `toSlugCandidate` cuts the base to make room for a suffix with the same "no trailing hyphen" rule
  as `toSlug`. To avoid a second copy of that cut in the API, the cut is its own util of the topic,
  `truncateSlug(slug, maxLength)`, used by `toSlug` and exported next to it. The issue lists only
  `toSlug`; this is the one addition.
- `SLUG_MIN_LENGTH` is no longer used by the API (the length check moved into `toSlug`), so the root
  `index.ts` stops exporting it; it stays a constant of the topic.

## Layout

`packages/shared/src/slugs/`:

- `constants/`: `slug.constants.ts` (the three format constants and the slug patterns),
  `transliteration.constants.ts` (the two tables, the `зг` rule, the apostrophe and word patterns).
- `schemas/slug-schema/`: `slugSchema` and its spec, moved from `workspaces`.
- `utils/`: `to-slug/`, `truncate-slug/`, `transliterate/` (internal), each with its spec and index.
- `workspaces` imports `slugSchema` through `@/slugs/schemas`; its constants lose the slug three.

`apps/api/src/modules/workspaces/`: `workspaces.constants.ts` without the tables and patterns,
`workspaces.utils.ts` with `toSlugBase`, `toSlugCandidate`, `toWorkspace`.

## Tasks

Commits on `my-442-shared-slugs`; each with its tests, the whole suite green.

1. **Docs.** This plan (`docs:`).
2. **Slugs topic.** The topic in `packages/shared`, the format moved out of `workspaces`, the API on
   `toSlug` (one `feat:`). Test first: the `toSlug` spec (the cases of
   `tests/unit/workspaces.utils.spec.ts`), seen failing because the module is missing; the API keeps
   the `toSlugBase` and `toSlugCandidate` tests, e2e and integration are untouched.
3. **Docs.** `ai/map.md` (the `slugs` topic, the slimmer workspaces module), README only where it
   describes the moved code (`docs:`).

## Verification

The checks of `AGENTS.md` and `test:integration`. By hand, on my own server and throwaway Postgres:
`Мій простір` is `mii-prostir`, again `mii-prostir-2`, `Згадка Їжака` is `zghadka-yizhaka`, `!!!` is
`workspace`, a taken own slug `409` `SLUG_TAKEN`, a bad slug `400`, `GET` lists only the caller's.
