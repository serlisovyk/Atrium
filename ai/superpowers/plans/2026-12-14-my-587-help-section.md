# Help section

**Goal:** MY-587. Behavior is in `../specs/2026-12-14-my-587-help-section.md`.

**Decisions:** none new; the route tree and markdown rendering follow `tanstack-router` and
`react-markdown-single-renderer`.

## Author's answers (issue, 2026-12-14)

1. The help has a layout route of its own, open to everyone: logo, language switch, «Увійти» or «До
   застосунку».
2. Texts: `features/help/content/{uk,en}/<section>.md` through `import.meta.glob` with `?raw`; the
   order and titles come from one constant `HELP_SECTIONS`; no frontmatter, no new dependency; a
   missing translation shows `uk`.
3. Entry points: «Довідка» in the user menu and a link on the login page; no hotkey.

## Choices made in this plan

- **Routes.** `help.tsx` (layout, path `/help`, `validateSearch` for `q`), `help/index.tsx`,
  `help/$section.tsx`. The layout component is `HelpLayout` in `app/layout`, built on `BaseLayout`.
- **`BaseLayout` takes a header slot.** `renderHeader` (default: `Header`) next to `renderSidebar`;
  the help header has no workspace, timer or user, which need a session. The menu button moves out
  of `Header` into `HeaderMenuButton` so both headers share it.
- **Sidebar.** `HelpSidebar` is `SidebarShell` with `SidebarLink` items. `SidebarLink` learns the
  route `/help/$section` (a `section` prop next to `slug`) and an optional `query` that highlights
  the label; its label key type also takes the `help.sections.*` keys. The matched subheadings go
  through its existing `action` slot.
- **No «user menu» exists** (the header has a plain `UserLink`), so the help entry is an icon button
  in the header actions, which is also what the issue's «Готово когда» asks ("from the header").
- **Content.**
  `import.meta.glob('../content/*/*.md', { query: '?raw', import: 'default', eager: true })`: the
  texts are small and a section renders without a loading state. `HELP_SECTIONS` holds `id`, `icon`
  and the i18n keys of the title and the card line; `HELP_START_CARDS` holds the three questions and
  the section each links to.
- **Search.** `searchHelp(query, language, titles)` is a pure function over the sections: it returns
  the matching sections with their matched subheadings. `getHelpHeadings` reads `##` and `###` lines
  outside code fences. The field uses `useSearchText` (debounced, URL-backed) from `shared/filters`.
- **Pages.** `HelpPage` (home) and `HelpSectionPage` of `pages/`; an unknown id renders
  `NotFoundPage`.

## Commits (each with its test, written first and seen red)

1. `docs:` this plan and the spec.
2. `feat:` `features/help` core: `HELP_SECTIONS`, the content files, `getHelpText` (fallback),
   `getHelpHeadings`, `searchHelp`.
3. `feat:` the help layout, routes and pages (`BaseLayout` header slot, `HelpHeader`, `HelpSidebar`,
   `HelpSearch`, `HelpSectionPage`, `HelpPage`), with the route tests: a section in the current
   language, the language switch, the search, the unknown section.
4. `feat:` the entry points: the header button and the login link.
5. `docs:` the map, README.

## Verification

The six checks of `AGENTS.md`; by hand on my own web server and API: `/help` and `/help/start`
logged out and in, `uk` and `en`, search by a subheading, the unknown section, desktop and 390 px,
keyboard and mouse, both themes.
