# Prettier wraps the prose of the documents

MY-808. The width of at most 100 characters in the documents is held only by reviewers; Prettier
holds it instead. No spec: no user-visible behavior changes.

## Changes

- `.prettierrc`: an `overrides` entry for `ai/**/*.md`, `AGENTS.md`, `CLAUDE.md` and `README.md`
  (a glob without a slash matches the name in every folder) with `proseWrap: "always"`,
  `printWidth: 100` and `embeddedLanguageFormatting: "off"`. Code files keep their settings.
- The help articles and the privacy text of `apps/web` match no glob; `.claude` stays ignored.
- `embeddedLanguageFormatting: "off"`: code blocks of a document follow its `printWidth`, so
  Prettier would rewrite a snippet made for the width of the code. They stay as written; the price
  is that Prettier no longer formats a new snippet.
- The indexes (`ai/superpowers/plans/README.md`, `specs/README.md`, `ai/decisions/README.md`) wrap
  like any document: no exception to remember, and `docs:check` reads a wrapped entry as one item.
- `ai/workflow.md` goes over its 80 lines once wrapped: step 8 is tightened first, in its own
  commit, without losing a fact. The limits and `scripts/docs-check` stay.
- `ai/rules/docs.md` and `ai/rules/tooling.md` state the width; the «Width» item of
  `ai/skills/self-review.md` goes away.
- `scripts/` needs no change: `.prettierrc` is already in the list that makes `verify` check all
  files, and lint-staged already runs Prettier on Markdown.

## Commits

1. `docs:` this plan.
2. `docs:` `ai/workflow.md` tightened.
3. `style:` the config and the mechanical reformat.
4. `docs:` the rules and the skill.

## Verification

- A throwaway script outside the repo compares each reformatted file with its previous version: the
  text with whitespace collapsed, and the block structure in the Markdown parser of Prettier and in
  a CommonMark + GFM parser.
- `pnpm format:check`, `docs:check`, `lint`, `test:scripts`; `pnpm verify` on the last commit.
- A line of prose over 100 characters fails `format:check`, and the pre-commit hook wraps it (a
  throwaway commit, removed).
- The lines over 100 left outside tables and code blocks are each unbreakable.
