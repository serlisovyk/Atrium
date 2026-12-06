# Search highlight

**Goal:** MY-475: the admin users search marks where the query matches in the name and the email of
each row. Behavior: the spec of the same name.

**Decisions:** none touched. The unit follows the `packages/ui` pattern (one folder per component,
types in `types/`, tokens in `styles/tokens.css`).

## Author's decisions

The recommended answers were accepted; the rejected alternatives stay for the record.

1. **Where the unit lives.**
   - **Decided: `packages/ui`, `Highlight`.** It is presentational and knows nothing of routes,
     i18n or the API, like `Avatar` and `Badge` there. Its colour is a design token of the package,
     and the next search (members, tasks, notes) imports it from `@atrium/ui` with no move. Its
     tests sit next to it, in the package that already runs them.
   - Alternative: `apps/web/src/shared/components/`. No rebuild of `@atrium/ui` and one package
     less in the change, but `shared/components` holds what is tied to the app (`ButtonLink` needs
     the router, `Pager` and `Logo` the app texts), and the token would still live in `ui` or be
     split from its only consumer.
   - Alternative: inside `features/admin`. Rejected: a second search would copy it, and
     `architecture.md` says something two features need moves to `shared/`.
2. **The token values** (one declaration, `--color-highlight`, in the colour group; the `<mark>`
   keeps the text colour, so the pair is `--color-text` on `--color-highlight`):

   | Scheme | `--color-highlight` | `--color-text` | Contrast text on it | On the surfaces (raised) |
   | ------ | ------------------- | -------------- | ------------------- | ------------------------ |
   | light  | `#fde047`           | `#0a0a0a`      | 15.02:1             | 1.32:1 (hue, not luma)   |
   | dark   | `#665200`           | `#f5f5f4`      | 6.94:1              | 2.47:1 on `#121212`      |

   The dark value is a deep amber, so a bright yellow block does not glare on a black screen and
   the light text stays above 4.5:1. Alternative: `#6b5500` (6.58:1, a little more yellow) or a
   light yellow in both schemes with dark text forced on `mark` (rejected: the text would no longer
   keep its own colour, which the issue asks for).

3. **A blank or whitespace query** is trimmed inside the unit and then treated as empty: the text
   returns as is. The search form already trims before it calls `onSearch`; the unit does not rely
   on it.

## Layout

- `packages/ui/src/components/highlight/`: `Highlight` renders `text` as a fragment, the matches of
  `query` (case-insensitive, regular expression characters escaped) wrapped in `<mark>`. Types in
  `types/highlight.types.ts`, styles in `highlight.module.css` (`background: var(--color-highlight)`,
  `color: inherit`). The splitting is a pure `utils/split-by-query/` function, tested on its own.
  Exported from the package index.
- `--color-highlight` in `tokens.css`, colour group, with its contrast pair in `tokens.spec.ts`.
- `features/admin/components/admin-user-item`: `name` and `email` go through `Highlight`; the item
  gets the active term as a prop, passed down from `AdminUsersScreen` through `AdminUsersList`.
- `ai/map/packages.md` (the component and the token), `ai/map/web.md` only if a line changes.

## Tasks

1. **Docs.** This plan and the spec (`docs:`).
2. **Highlight.** Test first, in `packages/ui`: several matches, case, escaped characters (`.`, `+`,
   `(`), Cyrillic, an empty query, a whitespace query; the token and its contrast pair (`feat:`).
3. **Admin rows.** Test first, in the admin screen spec: searching `ada` marks `Ada` in the name
   and `ada` in the email, `a+b` renders without an error, no search means no `<mark>` (`feat:`).
4. **Docs.** The maps (`docs:`).

## Verification

The checks of `AGENTS.md`. The controller runs the «Готово когда» cases in a browser: desktop and
390 px, the light and the dark scheme.
