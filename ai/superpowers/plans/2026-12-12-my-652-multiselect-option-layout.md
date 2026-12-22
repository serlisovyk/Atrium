# Multi-select option layout

**Goal:** MY-652. Behavior is in `../specs/2026-12-12-my-652-multiselect-option-layout.md`.

## Author's answers (issue, 2026-12-12)

1. A long option text wraps onto the next line, no ellipsis, no hover tooltip.
2. The text takes the free space, left-aligned; the check mark at the right edge; the arrow is the
   lucide chevron of `SelectField` at the same offset, turned while the list is open, never over the
   chips.

## Choices made in this plan

- **The option text gets its own element.** `.optionText` (`flex: 1`, `min-width: 0`, wrapping)
  holds the label or `content`; the check stays a sibling. This replaces
  `justify-content: space-between`.
- **The arrow lives in the control.** `ChevronDown` is placed absolutely in `.control` (as in
  `SelectField`) and the control's end padding grows by the arrow's width, so wrapped chips stop
  before it. It turns by CSS from `.input[aria-expanded='true']` (`:has`, as the control already
  does for focus), no extra state.
- **No shared component.** The chevron is two lines of markup, so `SelectField` is not touched.

## Changes

- `packages/ui/src/components/multi-select-field`: the markup and the CSS.

## Tests (first, seen red)

- An option has its text in its own element and the check mark outside it; an option with `content`
  too.
- The field has the chevron, hidden from assistive technology.

## Verification

The six commands of `AGENTS.md`; by hand in the browser (desktop and 390 px, keyboard and mouse,
both schemes): the filters of the task list (Статус, Мітки) and the labels field of the task dialog,
with a long text and many chips.
