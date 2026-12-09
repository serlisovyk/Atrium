# dnd-kit for dragging cards and columns

Date: 2026-12-09 · Status: accepted

## Context

The board moves cards between columns and reorders columns. It has to work with the mouse, on a
phone and from the keyboard with screen-reader announcements, and the Atrium stack has no UI kit.

## Decision

- `@dnd-kit/core` and `@dnd-kit/sortable` with a mouse sensor (5 px), a touch sensor (the whole card
  is picked up after 250 ms, a 5 px tolerance, no separate handle) and a keyboard sensor (`Space`
  picks up and drops, `Escape` cancels).
- A column is dragged by its title, for an owner and an admin only; a card by anyone who may change
  its status (`getTaskAccess`): a guest drags only a task assigned to them, an archive nobody.
- A move is optimistic: the cache takes the new place at once, the mutation restores it on failure
  and a toast gives the reason; the client sends the neighbours, never a rank.

## Consequences

- Announcements and the instructions are in both languages (`board.drag.*`); the drop animation is
  off under `prefers-reduced-motion`.
- jsdom has no layout: a spec of dragging stubs `getBoundingClientRect` (`stubBoardLayout`) and
  drives the keyboard sensor; the mouse and the long touch are checked in the browser.
- Rejected: native HTML5 drag and drop (no touch, no keyboard, no announcements).
- Rejected: `@dnd-kit/react` (pre-1.0 and a different API from the stable core).
- Rejected: a touch handle on every card (the author wants the whole card to be the grip).
