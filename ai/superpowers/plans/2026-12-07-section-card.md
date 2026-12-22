# Section card

**Goal:** MY-479: one `Card` in `packages/ui` for the cards of the workspace overview, so the
surface, the heading and the `aria-labelledby` wiring exist once. The look does not change.

**Spec:** none. No observable behavior changes (same markup roles, same look), so there is nothing
new to specify; the tests pin the region and its name.

**Decisions:** none new.

## What the four cards share and where they differ

- `MembersOverview`, `RecentEvents`, `InvitesOverview`: the same `.section` and `.title` (grid, gap
  `--space-4`, `justify-items: start`, padding `--space-4`, `--radius-lg`, raised surface, raised
  shadow; `h2` at `--font-size-lg`, bold, tight line height), the same `useId` + `aria-labelledby`.
- `MembersOverview` also has a `.footer` (a flex row of the "all members" link and the `actions`
  node). The other two end with a single link as the last child.
- `WorkspaceSummary` is not the same card: gap `--space-2` (not 4), the name has
  `overflow-wrap: anywhere`, the region is named by `aria-label={name}` (no `useId`), and the body
  is a role line, not a section of content.

## Choices made in this plan

- **Heading level: a fixed `h2`.** All four cards are `h2` under the page `h1`, and `EmptyState`
  already fixes `h2` the same way. A `level` prop adds a type and a branch nothing uses.
  Alternative: a `level` prop, worth adding with the first card that sits at another depth.
- **Footer: a `footer?: ReactNode` prop (the author's choice).** It renders in its own flex row
  (`flex-wrap`, gap `--space-4`, centered), a grid item of the card, so it keeps `--space-4` from
  the content; nothing is rendered without it. All three cards pass their trailing links as `footer`
  (members: the list link and `actions`), so every card ends the same way. Alternative: plain
  `children`, which would leave the members footer as a feature copy.
- **`WorkspaceSummary` stays out.** Putting it on `Card` would either change its gap from 2 to 4
  (the look must not change) or add a gap prop for one card. It keeps its own `.summary`, which is a
  different block (a name and a role line), not a section of content. Out of scope by the author's
  decision.
- **Props:** `title: string`, `footer?: ReactNode` and `children`, the contract of `EmptyState`
  (`title` is the visible heading); no `className`.
- **Heading style.** `.title` moves into `card.module.css`. `overflow-wrap` is not added: it is only
  used by the summary.

## Layout

- `packages/ui/src/components/card/` (`index.tsx`, `card.tsx`, `card.module.css`, `card.spec.tsx`),
  `src/types/card.types.ts` (`CardProps`), exports in `components/index.tsx` and `src/index.ts`
  (alphabetical, after `Button`).
- `apps/web`: `members-overview`, `recent-events`, `invites-overview` render `<Card title=...>`;
  their `.section` and `.title` are deleted (all three lose their CSS module). `useId` goes with
  them.
- Docs: `ai/map/packages.md` (the `card` component), this plan and its index entry.

## Tasks

Commits on `my-479-section-card`; each one with its tests, the whole suite green.

1. **Docs.** This plan (`docs:`).
2. **Card.** Test first in `packages/ui`: the region is named by the heading text, the heading is
   level 2, the children are rendered, the footer is rendered when given and absent otherwise. Then
   the component, its CSS, the types and the exports (`feat:`).
3. **Overview cards.** The three cards move onto `Card`, their CSS copies are deleted; the existing
   overview specs stay green and are the test of this step (`refactor:`).
4. **Docs.** `ai/map/packages.md` (`docs:`).

## Verification

The checks of `AGENTS.md`. The controller runs the overview in a browser: desktop and 390 px, both
color schemes, compared with `main`.
