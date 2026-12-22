# Content width and workspace overview

**Goal:** MY-473: one centered content column in the layouts, and an overview with members, recent
events and invites. Behavior: the spec of the same name.

**Decisions:** `queries-layer-and-api-query-keys`, `session-area-and-components-folder`.

## Decisions of the author (all four recommendations approved)

1. **Max width of the column.** Decided: **1080 px** (`--content-width: 67.5rem`) for every screen
   and **720 px** (`--content-width-narrow: 45rem`) for the narrow ones (account, settings): two
   tokens in the layout group of `tokens.css` used by one rule in the layout layer. Alternatives:
   960 px (tighter, the log and member rows lose room), 1200 px (long rows on a 1920 px screen).
2. **Order of the first five members.** Decided: **as the API returns them**. `MEMBER_ORDER` is
   `role asc, createdAt asc, userId asc`, and the role enum runs owner, admin, member, guest, so the
   owner and the managers already come first and the same order shows on `/members`. Alternative:
   sort again on the client (a second copy of the rule, no gain).
3. **Page size of the events.** Decided: **pass `pageSize=5`**; the API already accepts it (default
   20, max 100) and `auditEventsQuerySchema` validates it, so no API change; the service gets an
   optional `pageSize`, the query key gets it too. Alternative: take the default 20 and cut to 5 on
   the client (four times the rows for nothing).
4. **Active invites count.** Decided: **show it** for owner and admin, from the existing
   `useInvitesQuery(slug)` (the list is already scoped and only managers can read it), counted on
   the client as links not revoked, used or expired, with a link to the members screen where they
   are managed. Alternative: leave it out of this issue (one more request on every overview).

## Choices made in this plan

- **One rule in the layout.** `BaseLayout` and `PlainLayout` put a centered inner column of
  `max-inline-size: var(--content-width)` inside `main`; a screen asks for the narrow one with a
  `data-content-width='narrow'` attribute on the page root of the route, not with its own CSS.
  Screens carry no copy of the width.
- **Overview in two columns.** A grid of the existing sections: members on the left, events and
  invites on the right from `48rem`, one column below. Each block is its own section component with
  an empty state and a `LoadError`.
- **Events block reuses the audit row.** The list of `features/audit` is rendered as it is (MY-476
  adds its icons); the block shows only for owner and admin, as the log link in the sidebar and the
  API.
- **Members block** cuts the list to five on the client and shows the count with the link to all.

## Tasks

1. **Docs.** This plan and the spec (`docs:`).
2. **Column.** The tokens and the layout rule, test-first on the attributes (`feat:`).
3. **Members block.** Five members, the count, the link, the empty state (`feat:`).
4. **Events block.** `pageSize` in the service, the key and the query; the block for managers only
   (`feat:`).
5. **Invites count** if question 4 is yes (`feat:`).
6. **Docs.** README and the map (`docs:`).

## Verification

The checks of `AGENTS.md`. The controller opens the overview at 1920 px, desktop and 390 px.
