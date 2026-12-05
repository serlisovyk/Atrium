# Route guards live in the router

Date: 2026-12-05 · Status: accepted

## Context

The shell is for signed-in users and the auth screens for visitors. A guard can be a component that
watches the session and renders a redirect, or a `beforeLoad` of the route that decides when the
address changes.

## Decision

- A guard is the `beforeLoad` of a route (`_shell`, `_auth`), written as a function of `features/auth`
  (`requireSession`, `redirectGuest`) that throws the router's `redirect`.
- It awaits the session query through the `QueryClient` in the router context, so a reload with a valid
  refresh cookie waits for the restore instead of flashing `/login`.
- `redirect` after a sign-in is a search parameter of `/login`, accepted only as an internal path.

## Consequences

- The guard runs on a navigation, not when the session changes: logout and sign-in navigate on their
  own, with no race against a guard, and the history entry is replaced.
- A session that ends while a screen is open does not move the screen; the next navigation does.
- The router needs the client in its context: tests build a router with a client of their own.
- Rejected: a reactive guard component. It redirects the moment the session ends, so logout would land
  on `/login?redirect=...` and a sign-in would race the return address.
