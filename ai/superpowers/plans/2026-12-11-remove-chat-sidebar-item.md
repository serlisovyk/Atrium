# Removing the Chat item from the sidebar

**Goal:** MY-631: the workspace sidebar no longer has the disabled «Чат» item; chat is an idea, not
a phase (decision `chat-and-calls-are-ideas`). No spec: the only behaviour change is the removed
item.

Nothing is left to decide; no stop for approval.

## Choices made in this plan

- **Remove the `chat` entry of `MODULES`** and the `MessageSquare` import; the planner and documents
  items stay.
- **Remove `shell.nav.chat`** from both locales: `MODULES` is its only user (checked with a search).
- **No shortcut to remove**: chat never had one; the `?` list is untouched.
- **No current doc lists the sidebar items** (`ai/map/web.md`, `README.md`), so no doc changes; the
  archive under `ai/superpowers/` is not edited.

## Task 1: the item and its texts

1. In `sidebar.spec.tsx` drop `Чат` from `MODULE_NAMES`, expect two «скоро» badges, and add a test
   that the navigation has no «Чат» text. See it fail.
2. Remove the entry and the translations; the test passes.
3. Verification of `AGENTS.md`, and the browser at desktop and 390 px, light and dark, collapse
   still works.
