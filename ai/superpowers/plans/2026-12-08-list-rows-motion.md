# List rows motion

**Goal:** MY-484: the rows of the members, invites, log and admin accounts lists slide in on the
first opening of the screen and a row that comes later is highlighted. Behavior: the spec of the
same name.

## Author's decisions (2026-12-08, final)

- A new row: a hook remembers the ids of the rows of the first load while the list is on screen; a
  row whose id was not there is marked new and highlighted. Not by `createdAt`.
- Changing the page: no stagger; the stagger runs only when the screen first opens.
- Four lists only: members (`MemberList`), invites, the log (`AuditList`), the admin accounts. Not
  the overview blocks, not the guests of a project.
- Stagger: the first 8 rows, a step of about 40 ms, the duration from the motion tokens.
- `prefers-reduced-motion: reduce`: no motion and no highlight.

Nothing is left to decide in the plan; no stop for approval.

## Choices made in this plan

- **One hook, `useRowMotion`, in `shared/hooks`.** It takes the ids of the rows on screen
  (`undefined` while loading or when motion is off) and a `scope`, and returns `getRowMotion(id)`:
  `'enter'` for the rows of the first load, `'new'` for a later id, nothing otherwise. State is a
  `useState` adjusted during render, no effect and no ref: the known ids are not server data, they
  are what this screen has already shown.
- **Pagination and search.** The paginated lists pass a `scope` (`page`, `page` + search term). With
  `keepPreviousData` the old rows stay until the new ones arrive, so a scope change only arms a
  rebase: the first set of ids that differs from the known ones becomes the new starting point,
  silently, and the stagger is over for good. Rejected: telling a page change by the shared ids of
  two results (a background refresh could replace every row too).
- **Markup is one attribute.** An item takes `motion` and writes `data-row-motion` on its `<li>`;
  the look is one global file in `packages/ui` (`styles/row-motion.css`), so the four item modules
  repeat nothing. The stagger delay is `:nth-child(n)` rules (rows 1 to 7 by position, row 8 and
  later share the eighth's delay: a row never changes its animation when it moves, so a row that
  shifts up after a removal does not replay it), so no inline style and the cap of 8 lives in CSS
  next to the step. Rejected: an inline `--row-index` per row.
- **Tokens.** New `--duration-stagger: 40ms` and `--duration-highlight: 1600ms`, zero under reduced
  motion like the other motion tokens; the slide takes `--duration-base` and `--ease-standard`; the
  highlight tint is the existing `--color-accent-soft` (already checked for text contrast on both
  schemes). Delay and highlight being `0ms` under `reduce`, there is no `reduce` block in the
  stylesheet.
- **Opt-in per list.** `MemberList` has no motion when it is given a `limit` (the overview);
  `AuditList` takes `hasMotion`, which `AuditLog` sets and `RecentEvents` does not.
- **The hook is the only place that knows "new".** The items take the value, they do not compare
  ids.

## Shared files

`ai/map/web.md`, `ai/map/packages.md`, the two indexes: a line each. No locale, no router, no
`ContentColumn`.

## Tasks

Commits on `my-484-list-rows-motion`, each with its tests written first and seen red.

1. **Docs.** This plan and the spec (`docs:`).
2. **Hook and styles.** Test first: `renderHook` for `useRowMotion` (first load enters, a later id
   is new, a removed id changes nothing, loading gives nothing, a scope change rebases silently, off
   when `ids` is `undefined`); a `ui` spec for the tokens and the stylesheet. Then the hook, the
   tokens, `row-motion.css` (`feat:`).
3. **Lists.** Component tests per list (rows of the first load carry `enter`; a row added by a
   refetch or an action carries `new`; page change marks nothing; the overview lists carry nothing).
   Then the item props and the lists (`feat:`).
4. **Docs.** The maps (`docs:`).

## Verification

The checks of `AGENTS.md`, and the browser on a throwaway API: open each list, create an invite and
join as a member in a second session, page the log, desktop and 390 px, both themes, reduced motion
emulated.
