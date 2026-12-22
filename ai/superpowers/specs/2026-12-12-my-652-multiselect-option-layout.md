# Multi-select option layout

Spec for MY-652: how `MultiSelectField` lays out its options and its field.

## Today

An option spreads its parts to the edges (`justify-content: space-between`), so the text of a short
option sits in the middle or on the right. The field has no arrow, so it does not read as a
drop-down.

## Behavior

- **Option.** The text (or the custom `content`, e.g. a colour dot and a name) takes the free width
  and is aligned to the left; the check mark of a chosen option sits at the right edge. A long text
  wraps onto the next line: it is never cut and needs no tooltip.
- **Arrow.** The field shows the same `ChevronDown` as `SelectField` at the right edge, with the
  same offset. It turns upside down while the list is open. It is decoration: not focusable, not
  announced, ignores the pointer (a click on it reaches the field below). The chips and the typed
  text never run under it.
- **Everything else** (keyboard, filtering, create row, limit, disabled) is as before.
