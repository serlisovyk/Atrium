# One toast store in `shared/toast`, shown by a host in the base layout

Date: 2026-12-06 · Status: accepted

## Context

`@atrium/ui` has a `Toast` that shows a message and closes itself, but nothing decided who mounts it
or how a message gets there. A member removed from a workspace is sent to `/`, a page that does not
know why; the message has to outlive the navigation and come from code that has no component to
render it.

## Decision

- `shared/toast` holds a Zustand store with one message (`show`, `close`) and the hooks that read it
  (`useToastMessage`, `useShowToast`, `useCloseToast`). It holds text that is already translated and
  knows no feature.
- `ToastHost` of `app/layout` is mounted once in `BaseLayout`, renders the message with the `Toast`
  of `@atrium/ui` and closes it by the button or by the toast's own timer.
- A feature calls `useShowToast()` with a `t(...)` text; it never mounts a `Toast` of its own.

## Consequences

- A notice survives a navigation and any feature can raise one. A second message replaces the first:
  there is no queue, severity or action button until a task needs one.
- The toast is shown only inside `BaseLayout`; the plain and the auth layouts have no host.
- Rejected: a `?notice=` search param read by the page (the notice stays in the address and returns
  on a reload); a context provider (a re-render of the tree for UI state a store scopes to one
  host).
