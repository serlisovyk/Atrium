# Map: web app, shell features

- Sidebars: `BaseLayout` takes a sidebar slot; `ShellLayout` fills it with `Sidebar`, `AccountLayout` with `AccountSidebar`; both use `SidebarShell` and one collapsed state. `SidebarProjects` folds (`isProjectsCollapsed` in `useSidebarStore`) and shows the first 7 active projects, the open one and `SidebarProjectsAll`.
- Account: the header `UserLink` opens `/account`; log out is in `SessionsSection`.
- Shortcuts: `features/shortcuts` holds the list, the key handler and the `?` dialog; `BaseLayout` passes `ShortcutsHost` the desktop flag and the sidebar toggle. `?` also fires on `Shift` + `Slash`; `ShortcutsList` lists the keys of the role, muted outside a workspace; `C` (new task) works on the page of an active project, is muted elsewhere and hidden for a guest.
