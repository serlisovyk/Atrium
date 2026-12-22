# Account section

**Goal:** MY-490: `/account` becomes a section with its own sidebar. Behavior: the spec of the same
name.

**Decisions:** none new for `ai/decisions/`: the choices follow `ai/rules/architecture.md` and
`ai/rules/react.md`.

## Author's decisions

Answers from the issue, final.

1. **Paths:** `/account` («Загальне»), `/account/security`, `/account/shortcuts`.
2. **One sidebar shell.** The `nav` with the popover, the collapsing, the mobile menu and the
   collapse toggle are extracted from `Sidebar`; the workspace sidebar and the account sidebar pass
   their items into it. `slug` of `SidebarLink` becomes optional. The sidebar is not copied.
3. **Admin pages** stay at `/admin/users` and `/admin/audit`, shown in the account layout; their
   links are in the account sidebar for a server admin only.
4. **One «collapsed» state** for both sidebars, the same store.
5. **No avatar menu.** Avatar and name link to «Загальне»; «Вийти» moves to «Безпека»; `?` opens the
   dialog from anywhere.
6. **The shortcuts page is a page of `src/pages`.** The shortcuts module moves from `app/shortcuts`
   to `features/shortcuts` (its own `refactor:` commit, before the `feat:`), so a page can use it. A
   feature never imports `app`: `useOpenWorkspace` moves to `features/workspaces`,
   `isEditableTarget` to `shared/utils`, the route of a navigate shortcut is typed from `ROUTES`,
   and the sidebar toggle and the desktop flag come into `ShortcutsHost` as props from `BaseLayout`.
7. **The admin pages lose their in-page links** (to the account log or the users, and «На головну»):
   the account sidebar replaces them.

Other choices, taken without a question:

- **Layout.** `BaseLayout` takes the frame (header, sidebar slot, `main` with `ContentColumn`,
  hosts) and a `renderSidebar` function that gets the id, the ref and the toggle handler of
  `useSidebar` (none: no sidebar). `ShellLayout` (the workspace) and `AccountLayout` pass their own
  sidebar. The new pathless route `_account` (a session required) replaces `_plain`; `PlainLayout`
  has no user left and is removed, with its test.
- **Routes.** `_account/account.index`, `account.security`, `account.shortcuts`, and
  `_account/admin` with `users` and `audit` moved from `_plain`; route ids in `useSearch` and
  `getRouteApi` follow.
- **Shell.** `SidebarShell` renders `nav`, the list and `SidebarToggle`; `Sidebar` and
  `AccountSidebar` pass `<li>` items as children. The admin items read `useServerAdminQuery`.
- **Pages.** `AccountPage` is «Загальне»; new `AccountSecurityPage`; new `AccountShortcutsPage`
  lists the keys with `ShortcutsList` of `features/shortcuts`.
- **Header link and logout.** `UserLink` (avatar and name, a `Link`) replaces `UserMenu` in
  `features/auth`; `useUserMenu` becomes `useLogout`, and `SessionsSection` gets the «Вийти» button.
- **i18n.** `shell.nav` gets `general`, `security`, `shortcuts`, `adminUsers`, `adminAudit`; keys no
  one reads (`admin.users.menu`, `account.title`) go.

## Shared files

- `ROUTES` (`shared/config`) and `route-tree.gen.ts` (MY-495), `SidebarProjects` untouched, the
  locale files, the admin pages only moved by route.
- `ai/map/web.md`, `README.md`, the indexes of `ai/superpowers/`.

## Tasks

1. **Docs.** This plan and the spec (`docs:`).
2. **Sidebar shell.** `SidebarShell` out of `Sidebar`, optional `slug`; the sidebar tests stay green
   (`refactor:`). 2b. **Shortcuts feature.** `app/shortcuts` becomes `features/shortcuts` as
   described in decision 6, the tests move with it and stay green (`refactor:`).
3. **Account layout and pages.** Test first (routes, sidebar items, admin items only for an admin,
   collapsed state shared, mobile menu), then the `BaseLayout` slot, `AccountLayout`, the `_account`
   routes, the pages (the shortcuts page in `src/pages`), the admin pages without their in-page
   links (`feat:`).
4. **Header link and logout.** Test first (the header link goes to the account, «Безпека» logs out),
   then `UserLink`, `useLogout`, the Playwright login scenario (`feat:`).
5. **Docs.** `ai/map/web.md`, `README.md`.

## Verification

The checks of `AGENTS.md`; by hand in the browser: desktop and 390 px, keyboard and mouse, both
schemes, the account sidebar collapsed and expanded, the mobile menu, an admin and an ordinary user.
