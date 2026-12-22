# Commands in the palette (Ctrl+K)

**Goal:** MY-647. The palette of `features/search` gets commands; the behavior is in
`specs/2026-12-16-my-647-palette-commands.md`.

**Decisions:** none new; it follows `queries-layer-and-api-query-keys`,
`own-components-and-css-modules` and the named exception for browser storage in
`ai/rules/security/auth-and-input.md` (a new key is listed there and on the privacy page).

## Author's answers (issue, 2026-12-11 and 2026-12-16)

1. The registry is `features/commands`; the palette takes the commands from it; a command and a key
   run one action.
2. `>` shows only commands; without it the commands are a group beside the search results.
3. Empty field: recent tasks and up to 5 frequent commands.
4. «Створити задачу» outside a project asks for the project in a second step of the same palette; in
   a project it opens the dialog at once.

## Design

- **No cycle:** `shortcuts` imported `search` (`useOpenSearch`), and `search` now needs `commands`,
  which needs `shortcuts` (`ShortcutKeys`). `ShortcutsHost` takes `onOpenSearch` from `BaseLayout`,
  like `onToggleSidebar`, so `shortcuts` no longer imports `search`.
- **`features/commands`:** `COMMAND_DEFINITIONS` (id, label key, keywords key, icon, the key of the
  list, who may run it, the kind of the second step) and `useCommands()`, which resolves them for
  the open workspace and project into
  `Command { id, labelKey, keywordsKey, icon, shortcutId, targets, run }`: a command the role may
  not run is dropped, `newTask` gets `targets: 'project'` outside an active project, and `run`
  counts the use and calls the same hooks the keys and the menus use (`useOpenCreateTask`,
  `navigate` with `ROUTES`, `useSetTheme`, `useSetLanguage`, `useLogout`).
  `useCommandTargets(command)` lists the projects or the workspaces of the second step
  (`CommandTarget { id, code, name, isArchived }`). Pure helpers: `matchCommands` (word beginning in
  the name and the keywords), `pickFrequentCommands`.
- **`shared/command-usage`:** like `shared/first-steps`: the key per user, the counts validated by
  zod, `recordCommandUse`, `readCommandUsage`, `removeAllCommandUsage`; `closeSession` calls the
  last, the privacy page and the security rule name the key.
- **`features/search`:** two new item kinds (`command`, `target`) and a group each; `getSearchView`
  takes the matched commands and the `>` flag; the palette hook holds the step (the command picked)
  and a `getStepView` for the targets; `SearchPaletteContent` changes the label and placeholder in a
  step; `SearchRow` gets an optional code and the hotkey.
- **Texts:** `commands.*` (names, keywords, step hints) and `search.groups.commands` in both
  locales; `search.start` goes away: the empty field always has commands.

## Steps (each is a commit)

1. `docs:` this plan and the spec.
2. `refactor:` `ShortcutsHost` takes `onOpenSearch`.
3. `feat:` `shared/command-usage`, the clean-up on sign-out, the privacy and rule lines.
4. `feat:` the commands in the palette: `features/commands` (the registry, `useCommands`,
   `useCommandTargets`, the matching), the groups, `>`, the steps, the rows, the texts, with the
   specs. `useLogout` navigates after the request through `mutateAsync`: the palette unmounts at
   once, so the callbacks of `mutate` never ran.
5. `docs:` README, the maps, the rule on keys and commands, the index lines.

## Tests (written first, seen red)

- `recordCommandUse` / `readCommandUsage` / `removeAllCommandUsage`: per user, counts, a broken
  value, `closeSession`.
- `matchCommands`: the beginning of a word, keywords, both languages of the keywords, case;
  `pickFrequentCommands`: the order by count, ties by registry order, the cap.
- `useCommands`: a member does not get settings, a guest does not get create; in an active project
  `newTask` has no step, elsewhere it has the project step; the theme command moves to the next
  theme.
- `SearchPalette` (over `renderRoute`): «тема» + `Enter` changes the theme; a member does not see
  «Налаштування простору», an owner does; `>` leaves only commands; «створ» + `Enter` in a project
  opens its create dialog; outside a project the second step lists the active projects and the pick
  opens the dialog; `Backspace` goes back; the empty field shows recent tasks and commands, the
  frequent ones first; the hotkey is in the name of the option; «Вийти» signs out.

## Verification

- The checks of `AGENTS.md`; `pnpm size` after the build.
- By hand on the demo seed against a throwaway API: the keys of the spec, desktop and 390 px,
  keyboard and mouse, light and dark, as an owner and as a member.
