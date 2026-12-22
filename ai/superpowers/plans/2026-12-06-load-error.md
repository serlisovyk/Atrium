# UI LoadError Plan

**Goal:** one `LoadError` in `packages/ui` replaces the load-error block that `profile-section`,
`member-list`, `invite-list`, `transfer-workspace-form` and `reset-password-screen` each render by
hand, and one `common.retry` key replaces the four `<feature>.retry` keys.

**Spec:** none: the block looks and behaves as before (the text in `role="alert"`, a secondary
button that asks again); the existing specs of the five components pin it. Branch
`my-457-load-error`, issue MY-457. Out of scope: one component for every query state, mutation
errors (`actionError`).

## Author decision (2026-12-06, final)

`LoadError` is a separate component with `message`, `retryLabel`, `onRetry`, not a variant of
`EmptyState`. `EmptyState` is a centred panel with an `h2` and an icon; an inline error is a line of
text and a button, left-aligned, and an `h2` there would put a heading in the page outline.

## Component

`packages/ui/src/components/load-error/`: `load-error.tsx`, `index.tsx`, `load-error.module.css`
(the `.error` rule of the five modules, moved as it is:
`display: grid; gap: var(--space-3); justify-items: start`), `load-error.spec.tsx`. Props in
`types/load-error.types.ts`, exported from `types/index.ts`, `components/index.tsx` (one line,
alphabetical) and the package root.

Markup: a `div` holding `<p role="alert">{message}</p>` and
`<Button variant="secondary" onClick={onRetry}>{retryLabel}</Button>`. The package has no i18n, so
both texts are props.

Spec, written first and seen failing: the message is in an alert; the retry button carries the label
and `onRetry` is called once on click. Keyboard use (Tab, Enter, Space) comes from the native
`Button`, which its own spec pins; it is checked by hand in the browser, not in this spec.

## Switching the callers

Only the error block of each component changes; the `isLoading` lines stay as they are (MY-458
renames them and merges first):

- `LoadError` from `@atrium/ui` with `message={t('<feature>.loadError')}`,
  `retryLabel={t('common.retry')}`, `onRetry={() => void refetch()}`; `Button` leaves the import
  where nothing else uses it (`transfer-workspace-form` still does).
- The `.error` rule leaves the five CSS Modules; their other rules stay.
- `account.retry`, `passwordReset.retry`, `members.retry`, `invites.retry` are deleted from `uk.ts`
  and `en.ts`; `common.retry` is added next to `common.cancel` (`uk` "Спробувати ще раз", `en` "Try
  again"). The `loadError` texts stay per feature.

## Docs

- `ai/map.md`: the `packages/ui` row lists `LoadError`.
- `ai/rules/react.md`: the line that says a failed request shows an error state names `LoadError` as
  the block for a failed load (one clause; the file is shared with MY-458, so the edit is a single
  line).
- `ai/rules/css.md`: nothing; no pattern changed.

## Verification

Order: the component and its spec (red, then green), the five components, the i18n key, docs; after
each step `pnpm typecheck` and the package tests are green; at the end the `AGENTS.md` checks one by
one. In the browser without an API every query fails, which shows the error state of each reachable
screen: retry with mouse and keyboard, desktop and 390 px, light and dark.
