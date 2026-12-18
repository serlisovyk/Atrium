# Map: packages

`packages/shared` and `packages/ui`. The index is `ai/map.md`.

## Shared package (`packages/shared`)

- `src/index.ts` — the only public entry.
- `src/<topic>/<role>/` — a folder per topic, inside it a folder per role (`constants`, `schemas`,
  `types`); the topic and each role have an `index.ts`; a file per resource, not a folder per
  schema (`schemas/error.schemas.ts`, its test beside it):
  - `errors` (`ERROR_CODE`, `FIELD_ERROR_CODE`, `toFieldErrorCode`, the envelope schemas) and `health`.
  - `audit` (event types), `auth` (register, login, me), `users` (`userSchema`, `emailSchema`, languages, themes, text sizes), `account`, `admin`, `workspaces` (role matrix), `invites`, `password-reset`, `slugs`, `projects` (`toProjectKey`), `statuses` (categories, colour palette, `OPEN_STATUS_CATEGORIES`, `CLOSED_STATUS_CATEGORIES`), `labels` (label, name limits), `sprints` (sprint, states, request bodies), `tasks` (task, create and update bodies, list query, priorities, limits, history event kinds, comments, feed, links), `time-entries` (entry, request bodies, limits), `timers` (timer, start request and answers), `realtime` (socket path, event names, `X-Tab-Id` and its schema, join and event schemas, the presence event).
  - `mentions` (`findMentions`, `findMentionedUserIds`, `formatMention`: the `@[Name](user:<uuid>)` of a comment, code skipped).
  - `ranks` (`rankBetween`, `initialRanks`: base-62 fractional ranks, plain-string order, `COLLATE "C"` in the database; `testing/` holds the arbitraries and limits of its property tests, not exported).
- `tsconfig.json` `paths` — `@/*` is the alias of the package for its own `src`, read by the build
  and the tests; each app repeats it to typecheck the source.
- `vite.config.ts` — the library build: one ESM file `dist/index.js`.
- `package.json` `exports` — types come from `src/index.ts`, the running code from `dist/index.js`:
  an app typechecks without a build, but runs and tests against the built file, so `pnpm build` goes
  before `pnpm test`.

## UI package (`packages/ui`)

- `src/components/<name>/`: `button`, `badge`, `card` (section with a heading, optional `footer` row), `scroll-table` (a `<table>` in a focusable, horizontally scrolling `region` named by `label`: first column pinned, numbers right-aligned with `tabular-nums`, `tfoot` as a total row), `visually-hidden`, `empty-state`, `load-error`, `spinner`, `skeleton` and `skeleton-list` (grey placeholders in a labelled `status`),
  `menu` (Popover API, Floating UI; grows from its `data-placement` side), `text-field` (`variant="title"`: large and borderless), `popover-chip` (a pill that shows a value and opens its children in a popover; Escape or a choice in a select closes it), `textarea-field`, `password-field`, `select-field`, `multi-select-field` (chips, search, create row; a manual popover list, ARIA combobox), `combobox-field` (an input with ready values: the list opens on focus and filters by the text, the text is the value, `onChoose` tells a choice from typing; a manual popover list, ARIA combobox), `date-field` (a button and a calendar popover, a `YYYY-MM-DD` string, week from Monday; the texts in `labels`, the language in `locale`; the date helpers in its `utils/` use UTC, no date library), `segmented-switch` (radio group, sliding highlight), `dialog` (native `<dialog>`, fades and scales; `headerContent` between the title and the close button; the body stays until the exit ends; `size` narrow, medium by default or wide, the wide one almost the window high), `confirm-dialog` (narrow), `avatar` (an optional `src` over the initials, shown once loaded; `shape="square"` for icons), `file-drop-zone` (one button that picks or takes a dropped file, rejects a wrong `accept` type or a file over `maxSize` before `onFile`; `progress` is a native `<progress>`; texts as props), `avatar-stack` (up to four avatars and «+N», a tooltip per name), `highlight` (`<mark>` around the matches of a query), `toast` (slides in and out; `hidden` is its closed state, `onExited` unmounts it; an `action` slot; hover or focus inside pauses its timer), `tooltip` (manual popover on hover and focus, optional `hint`), `label-chip` (a coloured dot and the name on a neutral ground), `bar-chart` and `line-chart` (own SVG at the container width, from series, labels and tones; a legend, a tooltip by hover and arrows, a table for screen readers); icons: `lucide-react`.
- `src/constants/` (`ICON_STROKE_WIDTH`), `types/` props, `hooks/` (`usePopoverPlacement`, exported for popovers of the apps), `utils/` (`wrap-index`, `place-popover` (writes `data-placement`), `has-transition`), `styles/` tokens (colours, the selected-state pair that becomes `Highlight` under forced colors, sizes, motion: `--duration-state`, `--duration-base`, `--ease-standard`, `--scale-enter`), the reset and `row-motion.css` (the global `data-row-motion` look: a stagger of the first eight rows, a fading tint; `--duration-stagger`, `--duration-highlight`); `vitest.setup.ts` at the root.
- Accessibility tokens: `--color-<role>-more`, `--link-decoration`, `--motion-scale`, switched by `data-contrast`, `data-links`, `data-motion` on `<html>` (settings: MY-585).
- Entries: `.`, `./styles.css`, `./testing`; `dist/` is the build. No i18n, router, query or `@atrium/shared`; `@ui/*` is its `src`.
