# Map: web app, shell features

| Feature folder           | Holds                                                           |
| ------------------------ | --------------------------------------------------------------- |
| `features/help`          | `HELP_SECTIONS`, the texts `content/{uk,en}/`, the search       |
| `features/shortcuts`     | the shortcut list, the key handler, the `?` dialog              |
| `features/search`        | the palette: `SearchPalette`, `useSearchQuery`, the groups      |
| `features/commands`      | `COMMAND_DEFINITIONS`, `useCommands`, `matchCommands`           |
| `features/notifications` | `NotificationBell`, the panel, `NotificationSettings`, realtime |
| `features/saved`         | `SaveTaskButton`, `SaveProjectButton`, the `/saved` page        |
| `features/ui-showcase`   | `UiShowcase`: the dev-only page of `@atrium/ui` components      |

- The sidebars are in `app/layout` (`Sidebar`, `AccountSidebar`, `SidebarShell`, `useSidebarStore`).
- `ShortcutsHost` is mounted by `BaseLayout`; `SearchPalette` is mounted by `BaseLayout`, opened by
  `SearchButton`.
- The help section `saved` (`content/{uk,en}/saved.md`) describes the star of `SaveButton`, the
  `/saved` page and the «Обране» group of `Sidebar`.
