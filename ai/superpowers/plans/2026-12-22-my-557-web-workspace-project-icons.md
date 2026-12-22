# Web: icons of a workspace and a project

MY-557. Spec: `../specs/2026-12-22-my-557-web-workspace-project-icons.md`. Follows the API of the
icons (`2026-12-22-my-555-api-workspace-project-icons`) and the uploader
(`2026-12-22-my-556-web-uploader-avatar`). Decisions: `s3-file-storage`,
`realtime-events-after-saving`; the `meta` invalidation of the query client.

## Decisions

- One block for the three pictures: `PictureSettings` in `shared/upload` with its drop zone and
  hook. A feature gives the target of the upload, the two mutations, the current picture and the
  texts that name its subject. `features/account` keeps only that wiring.
- One decorative picture for every place beside a name: `PictureIcon` in `shared/components`, a
  square `Avatar` hidden from assistive technology. Without `iconUrl` nothing renders it, so every
  place stays as it is.
- `Avatar` gets `size`: `sm` (the size of an icon), `md` (as now), `lg` (the settings).
- The key of a project stays beside its icon everywhere except the collapsed sidebar, where the icon
  takes its place; the key stays in the accessible name and joins the tooltip.
- `workspace:updated` carries the workspace without `role`, which differs per member. The web only
  invalidates on it. A changed slug moves an open page to the new address first and drops the old
  queries instead of refetching a `404`.
- The audit record of an icon keeps its type; `details.icon` chooses the text.

## Steps

1. `ui`: the sizes of `Avatar`, the showcase.
2. `shared` and `api`: the socket event, its schema, the bus event of a workspace, the listener.
3. `web`: `PictureSettings` out of the avatar block, the larger avatar.
4. `web`: the icon blocks of the workspace and project settings.
5. `web`: `PictureIcon` in the header menu, the sidebar, the project list, the overview, the search.
6. `web`: the handler of `workspace:updated`, the audit texts, the help.
7. `docs:` maps.

## Verification

Specs first for each step; integration of the event on PostgreSQL and Redis; `pnpm verify`,
`pnpm size`; a running API and web with the storage in headless Chrome: both blocks, a second
member, roles, an archived project, the collapsed sidebar, header widths, the audit texts, keyboard,
390 px and desktop, both schemes and languages, axe.
