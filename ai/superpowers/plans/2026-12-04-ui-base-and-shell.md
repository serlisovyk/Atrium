# UI Base and App Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development
> (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Slice 1 of milestone 2 (MY-396): the `packages/ui` component library with tokens and both
themes, TanStack Router with file-based routes, i18next in Ukrainian and English, and the app shell
with the sidebar, the header and the coming-soon modules; the health placeholder is gone.

**Architecture:** `packages/ui` is a React library built by Vite like `packages/shared`: types from
`src/index.ts`, code from `dist/index.js`, one stylesheet `dist/styles.css` with the tokens, the
reset and every component's CSS Module. It knows nothing of i18n, routing or the API: every visible
string is a prop. `apps/web` adds the router (routes in `src/app/routes/`, the generated tree
committed), i18n in `src/shared/i18n/`, the theme and language preferences in
`features/preferences/` and the shell in `features/shell/`. No auth and no workspace yet: the shell
is the layout of every route, with one Overview page; slice 3 moves it under `/w/$slug`.

**Tech Stack:** React 19 with the React Compiler, Vite 8 library mode, CSS Modules with
`light-dark()`, the Popover API with `@floating-ui/dom`, `@tanstack/react-router` +
`@tanstack/router-plugin`, `i18next` + `react-i18next`, Zustand with `persist`, Vitest + Testing
Library in jsdom.

**Spec:** `ai/superpowers/specs/2026-12-04-account-and-workspaces-design.md` (slice 1, "UI base").
Decisions: `own-components-and-css-modules`, `tanstack-router`, and the records Task 1 adds.

Not in this plan: the text field, password field, select, checkbox, dialog, avatar, toast and
spinner of the spec's component set. Each arrives with the first slice that needs it (fields and
spinner with auth, dialog, avatar and toast with workspaces), so no component is built without a
screen that uses it.

## Global Constraints

- The rules of `AGENTS.md` and `ai/rules/` hold; the ones this plan leans on: no comments, no `as`,
  no `../` imports, named exports, kebab-case files, a unit of two or more files in its own folder
  with an `index.ts`, values before `type` names inside an import.
- Package name `@atrium/ui`, depended on by `apps/web` through `workspace:*`. Inside the package its
  own `src` is the alias `@ui/*` (`@/*` already means `packages/shared/src` in the web app's
  typecheck); `apps/web/tsconfig.json` repeats `@ui/*` → `../../packages/ui/src/*`.
- `packages/ui` imports no i18n, router, query or `@atrium/shared` code; an app never deep-imports
  it: everything comes from `@atrium/ui`, the stylesheet from `@atrium/ui/styles.css`.
- Colour tokens use `light-dark()`: one declaration per role token, both values in it. `:root` has
  `color-scheme: light dark`; `:root[data-theme='light']` and `:root[data-theme='dark']` force one.
  The theme "system" is the absence of `data-theme`.
- Ukrainian is the fallback language. Supported languages are exactly `uk` and `en`. A browser
  language starting with `uk` picks `uk`, one starting with `en` picks `en`, anything else `uk`.
- localStorage keys: `atrium.theme` (`system` | `light` | `dark`), `atrium.language` (`uk` | `en`).
  Any other stored value is ignored as if absent.
- Breakpoint of the shell: the sidebar is static from `48rem` wide; below it, it is a popover opened
  from the header.
- Copy, Ukrainian / English: sidebar "Огляд" / "Overview", "Задачі" / "Tasks", "Планувальник" /
  "Planner", "Документи" / "Documents", "Чат" / "Chat", badge "скоро" / "soon"; theme "Тема" /
  "Theme" with "Системна" / "System", "Світла" / "Light", "Темна" / "Dark"; language "Мова" /
  "Language" with "Українська" and "English" (each in its own language in both locales); "Меню" /
  "Menu"; not-found "Сторінку не знайдено" / "Page not found" with the link "На головну" / "Go
  home"; overview title "Огляд" / "Overview", empty state "Тут з'явиться ваш простір" / "Your
  workspace will appear here".

## Review Focus

1. A stored theme or language that is not a known value (an old build, a hand edit): the app starts
   with the default, no crash, no blank page. Tests in Tasks 4 and 5.
2. A stored dark theme on reload: the first paint is already dark, no flash of light. `data-theme`
   is set in `main.tsx` before `createRoot`; checked in the browser in Task 6.
3. A menu used only from the keyboard: focus moves into it on open, arrows move between items,
   Escape closes it and focus returns to its button. Tests in Task 3 for focus and arrows; Escape
   and focus return are the browser's, checked by hand in Task 6.
4. The shell at 390 px: the sidebar opens from the header button, closes on Escape, an outside click
   and after following a link. Test for the link in Task 6; the rest by hand.
5. An unknown address, typed or reloaded on the dev server: the not-found page inside the shell with
   a way home, never a blank page. Test in Task 6.

---

### Task 1: Docs before code

**Files:**

- Add: `ai/superpowers/specs/2026-12-04-account-and-workspaces-design.md`, this plan.
- Modify: `ai/superpowers/specs/README.md`, `ai/superpowers/plans/README.md` (index lines),
  `ai/superpowers/specs/2026-12-04-atrium-design.md` (Phases), `ai/linear-task-template.md`
  (milestone names), `ai/map.md` (`packages/ui` row: planned for milestone 2; `apps/collab`: phase
  5).
- Create in `ai/decisions/` with index lines in its `README.md`:
  `2026-12-04-no-email-links-instead.md`, `2026-12-04-server-admin-by-env.md`,
  `2026-12-04-react-hook-form-and-i18next.md`, `2026-12-04-ui-package-built-like-shared.md`, all
  `accepted (not implemented)`.

- [ ] **Step 1: Rewrite the Phases of the design spec** to the Linear milestones: Phase 1 Foundation
      (repo setup, done), Phase 2 Account and workspaces (about 100 h, December to January, details
      in the new spec), Phase 3 Tasks, Phase 4 Personal planner, Phase 5 Documents, Phase 6 Chat,
      Phase 7 Extensions; their content unchanged, the months shifted by one; the checkpoint becomes
      "phases 1–5". Fix the phase numbers `ai/map.md` and `ai/rules/` cite.
- [ ] **Step 2: Write the four records** (about 30 lines each, `ai/rules/docs.md`): no email ever,
      links instead of letters (rejected: a create-user form with a temporary password); the server
      admin is the account with `ADMIN_EMAIL` (rejected: the first registered user, a role column);
      React Hook Form with the zod resolver (rejected: TanStack Form) and i18next with typed keys
      (rejected: Lingui, Paraglide); `packages/ui` built by Vite like `shared` (rejected: exporting
      the source, which makes the web app compile another package's aliases and CSS Modules).
- [ ] **Step 3: Verify.** `pnpm format:check`. Expected: exit 0.
- [ ] **Step 4: Commit** as `docs: plan the ui base and the app shell`.

### Task 2: `packages/ui` with tokens and the first components

**Files:**

- Create: `packages/ui/package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`,
  `src/index.ts`, `src/styles/tokens.css`, `src/styles/reset.css`, `src/testing/vitest.setup.ts`
- Create: `src/components/` with the unit folders `button/`, `badge/`, `visually-hidden/`,
  `empty-state/` (component, CSS Module, test, `index.ts`) and `src/components/index.ts`
- Modify: `apps/web/package.json`, `apps/web/tsconfig.json`, `apps/web/src/main.tsx`,
  `apps/web/src/app/app/app.module.css`, `eslint.config.js` (the React and browser block covers
  `packages/ui/**` too), `pnpm-workspace.yaml` (catalog: `react`, `react-dom`, `@types/react`,
  `@types/react-dom`, the Testing Library packages, `jsdom`, `@vitejs/plugin-react`,
  `babel-plugin-react-compiler`, `@rolldown/plugin-babel`, `@babel/core`)
- Delete: `apps/web/src/shared/styles/`

**Interfaces:**

- Produces:
  `Button({ variant?: 'primary' | 'secondary' | 'ghost', type?, ...ButtonHTMLAttributes })` (default
  `variant` `secondary`, default `type` `button`); `Badge({ children })`;
  `VisuallyHidden({ children })`;
  `EmptyState({ title: string, description?: string, action?: ReactNode })` (title as `h2`); the
  stylesheet `@atrium/ui/styles.css`.

- [ ] **Step 1: Scaffold the package.** `package.json`: `exports` `.` →
      `{ types: ./src/index.ts, default: ./dist/index.js }` and `./styles.css` →
      `./dist/styles.css`; scripts `build`, `typecheck`, `test`, `test:watch`; `react` and
      `react-dom` as peer and dev dependencies, `@floating-ui/dom` as a dependency.
      `vite.config.ts`: library mode, entry `src/index.ts`, format `es`, `fileName` `index`,
      `cssFileName` `styles`, the React plugin with the compiler preset as in the web app, every
      dependency and peer (and its subpaths, `react/jsx-runtime`, `react/compiler-runtime`)
      external. `tsconfig.json`: extends the base, `lib` DOM, `jsx` `react-jsx`, `types`
      `vite/client`, `paths` `@ui/*`. `vitest.config.ts`: jsdom, the setup file. The setup file adds
      jest-dom, cleanup, and gives `HTMLElement.prototype` `showPopover`, `hidePopover`,
      `togglePopover` and `HTMLDialogElement.prototype` `showModal`, `close` when jsdom lacks them
      (jsdom 31 has none), each toggling the `:popover-open` stand-in the tests read: the `open`
      attribute for the dialog, a `data-popover-open` attribute for popovers, and dispatching
      `toggle` with `newState`.
- [ ] **Step 2: Move the tokens.** `apps/web/src/shared/styles/tokens.css` and `reset.css` move to
      `packages/ui/src/styles/`; the colour tokens become `light-dark(<light>, <dark>)` with today's
      values; the `prefers-color-scheme` block goes; the two `data-theme` selectors from Global
      Constraints arrive. Add the tokens the shell needs (`--color-surface-sunken`,
      `--sidebar-width`, `--header-height`, `--shadow-popover`, `--z-popover`), each colour in both
      themes with the contrast of `ai/rules/css.md`. `src/index.ts` imports both stylesheets, then
      re-exports `./components`.
- [ ] **Step 3: Write the failing tests** for the four components:
  - `Button`: `renders a button of type button by default`; `calls onClick`;
    `does not call onClick when disabled`; `marks its variant` (`data-variant="primary"`; hashed
    module class names are not asserted).
  - `Badge`: `renders its text`.
  - `VisuallyHidden`: `keeps its text in the accessibility tree` (`getByText` finds it).
  - `EmptyState`: `renders the title as a level 2 heading`;
    `renders the description and the action when given`; `renders neither when absent`.
- [ ] **Step 4: Run** `pnpm --filter @atrium/ui test`. Expected: FAIL, modules not found. Commit as
      `test: cover the first ui components`.
- [ ] **Step 5: Implement the four components** with CSS Modules on the tokens only; `Button` sets
      `data-variant`; focus is visible on `:focus-visible`.
- [ ] **Step 6: Switch the web app.** `@atrium/ui: workspace:*` in `apps/web`; `main.tsx` imports
      `@atrium/ui/styles.css` instead of the two files; the web app's `tsconfig.json` gets `@ui/*`.
- [ ] **Step 7: Verify.** `pnpm build`, `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm lint:css`.
      Expected: all exit 0; `packages/ui/dist` holds `index.js` and `styles.css`;
      `pnpm --filter @atrium/web dev` shows today's page with the same look in both schemes. Commit
      as `feat: add the ui package with tokens, themes and the first components`.

### Task 3: `Menu`

**Files:**

- Create: `packages/ui/src/components/menu/` with `menu.tsx`, `menu-item.tsx`,
  `menu-item-radio.tsx`, `use-menu.ts`, `place-popover.ts`, `menu.module.css`, `menu.test.tsx`,
  `index.ts`
- Modify: `packages/ui/src/components/index.ts`

**Interfaces:**

- Produces: `Menu({ label: string, trigger: ReactNode, children })`,
  `MenuItem({ onSelect: () => void, children })`,
  `MenuItemRadio({ isChecked: boolean, onSelect: () => void, children })`;
  `placePopover(anchor: HTMLElement, popover: HTMLElement): () => void` (starts Floating UI's
  `autoUpdate` with `computePosition`, `flip`, `shift`, `offset`; returns the cleanup).

- [ ] **Step 1: Write the failing tests** in `menu.test.tsx`:
  - `names its button with the label and marks it as a menu button` (`aria-haspopup="menu"`,
    `aria-expanded="false"`).
  - `opens on click and moves focus to the first item` (`aria-expanded="true"`, the first `menuitem`
    has focus).
  - `moves focus with ArrowDown, ArrowUp, Home and End, wrapping at both ends`.
  - `calls onSelect and closes when an item is chosen` by click and by Enter.
  - `marks the checked radio item` (`role="menuitemradio"`, `aria-checked`).
- [ ] **Step 2: Run** `pnpm --filter @atrium/ui test`. Expected: FAIL. Commit as
      `test: cover the menu`.
- [ ] **Step 3: Implement.** The trigger is a `<button popoverTarget={id}>`, the list a
      `<div id popover="auto" role="menu" aria-label>`. `useMenu` keeps `isOpen` from the `toggle`
      event, starts `placePopover` on open and stops it on close, focuses the first item on open,
      handles the arrow keys; an item's select hides the popover. Escape, outside click and focus
      return come from the Popover API.
- [ ] **Step 4: Verify.** `pnpm --filter @atrium/ui test`, `pnpm typecheck`, `pnpm lint`. Expected:
      exit 0. Commit as `feat: add the menu on the popover api`.

### Task 4: i18n

**Files:**

- Create: `apps/web/src/shared/i18n/` with `index.ts`, `i18n.ts` (init), `i18next.d.ts` (the
  `CustomTypeOptions` merge), `constants/` (`LANGUAGES`, `DEFAULT_LANGUAGE`,
  `LANGUAGE_STORAGE_KEY`), `types/` (`Language`, `LocaleShape<T>`), `locales/` (`uk.ts`, `en.ts`),
  `detect-language/` (`detect-language.ts` and its test)
- Modify: `apps/web/package.json` (`i18next`, `react-i18next`), `apps/web/src/main.tsx`,
  `apps/web/src/shared/testing/vitest.setup.ts`

**Interfaces:**

- Produces: `Language` (`'uk' | 'en'`);
  `detectLanguage(stored: string | null, browserLanguages: readonly string[]): Language`; `uk`
  (`as const`) and `en` (`satisfies LocaleShape<typeof uk>`, so a missing or extra key fails the
  typecheck); the initialised `i18n` instance, which sets `document.documentElement.lang` on every
  language change.

- [ ] **Step 1: Write the failing tests** for `detectLanguage`: `uses a stored supported language`;
      `ignores a stored unknown value`; `picks uk for uk-UA and en for en-GB`;
      `takes the first supported browser language`; `falls back to uk`.
- [ ] **Step 2: Run** `pnpm --filter @atrium/web test`. Expected: FAIL. Commit as
      `test: cover the language detection`.
- [ ] **Step 3: Implement** `detectLanguage` and the init: `resources` `{ uk, en }`, `fallbackLng`
      `uk`, `lng` from `detectLanguage(localStorage, navigator.languages)`,
      `interpolation.escapeValue` false; the locales hold the copy of Global Constraints. The test
      setup switches i18n to `uk` before each test.
- [ ] **Step 4: Verify.** `pnpm --filter @atrium/web test`, `pnpm typecheck`; then delete one key
      from `en.ts` and run `pnpm typecheck` again. Expected: green, then a type error naming the
      key; restore it. Commit as `feat: add i18next with ukrainian and english`.

### Task 5: Theme and language preferences

**Files:**

- Create: `apps/web/src/features/preferences/` with `index.ts`, `constants/` (`THEMES`,
  `THEME_STORAGE_KEY`), `types/` (`Theme`), `theme-store/` (`theme.store.ts` and its test),
  `apply-theme.ts`, `set-language.ts`, `theme-menu/`, `language-menu/` (component and test each)
- Modify: `apps/web/package.json` (`zustand`)

**Interfaces:**

- Consumes: `Menu`, `MenuItemRadio` (Task 3); `i18n`, `Language`, `LANGUAGES`,
  `LANGUAGE_STORAGE_KEY` (Task 4).
- Produces: `Theme` (`'system' | 'light' | 'dark'`); `useThemeStore`: a Zustand store
  `{ theme: Theme, setTheme(theme: Theme): void }` with `persist` under `THEME_STORAGE_KEY`, whose
  `merge` drops a stored value that is not a `Theme`; `applyTheme(theme: Theme): void` (sets or
  removes `data-theme`), subscribed to the store once at module load, so every change reaches the
  document without an effect; `setLanguage(language: Language): void` (stores,
  `i18n.changeLanguage`); `ThemeMenu()`, `LanguageMenu()`.

- [ ] **Step 1: Write the failing tests:**
  - theme store: `starts as system when nothing is stored`; `ignores an unknown stored value`;
    `setTheme dark persists it and sets data-theme dark`; `setTheme system removes data-theme`.
  - `ThemeMenu`: `checks the current theme`; `choosing Темна sets data-theme dark`.
  - `LanguageMenu`: `choosing English switches the interface and the lang attribute` (the menu's own
    label becomes "Language", `document.documentElement.lang` is `en`, the stored value is `en`).
- [ ] **Step 2: Run** `pnpm --filter @atrium/web test`. Expected: FAIL. Commit as
      `test: cover the theme and language preferences`.
- [ ] **Step 3: Implement.** No effect anywhere: `setTheme` and `setLanguage` are called from the
      menu's `onSelect`. `persist` hydrates synchronously from localStorage, so `main.tsx` calls
      `applyTheme(useThemeStore.getState().theme)` before `createRoot`. Tests reset the store and
      localStorage between cases.
- [ ] **Step 4: Verify.** `pnpm --filter @atrium/web test`, `pnpm typecheck`, `pnpm lint`. Expected:
      exit 0. Commit as `feat: add the theme and language preferences`.

### Task 6: Router and app shell

**Files:**

- Create: `apps/web/src/app/routes/` with `__root.tsx`, `_shell.tsx`, `_shell/index.tsx`;
  `apps/web/src/app/router.ts` (router and the `Register` merge);
  `apps/web/src/app/route-tree.gen.ts` (generated, committed)
- Create: `apps/web/src/features/shell/` with `index.ts`, `constants/` (`MODULES`: the four
  coming-soon items with their i18n keys), `app-shell/`, `sidebar/`, `app-header/`,
  `overview-page/`, `not-found-page/` (component, CSS Module, test each)
- Create: `apps/web/src/shared/testing/render-route.tsx` (`renderRoute(path: string)`: a router on
  `createMemoryHistory`, inside the providers)
- Create: `apps/web/.env.sample` (`API_PROXY_TARGET`)
- Modify: `apps/web/package.json` (`@tanstack/react-router`; dev `@tanstack/router-plugin`),
  `vite.config.ts` (the router plugin before React; proxy target from `API_PROXY_TARGET` via
  `loadEnv`, default `http://localhost:3000` as a named constant), `src/app/app/` (`App` renders
  `RouterProvider`), `src/app/providers.tsx`, `.prettierignore` and `eslint.config.js` (ignore
  `route-tree.gen.ts`)
- Delete: `apps/web/src/features/health/`, the health test cases of `app.test.tsx`
- Docs: `ai/map.md` (web table, `packages/ui` section, routes, aliases, env), `ai/rules/style.md`
  (`@ui/*`; route files: `__root.tsx`, `_shell.tsx` and `export const Route` are the plugin's names;
  a route file holds only its `Route`, the page is a feature component), `ai/rules/css.md` (global
  styles live in `packages/ui/src/styles/`; `light-dark()` for colour tokens), `ai/rules/react.md`
  (translation setup exists: every visible string through `t`; Zustand confirmed, the _(proposed)_
  mark goes), `AGENTS.md` (the Zustand row loses _(proposed)_), `README.md` (structure, env,
  scripts), decision statuses: `tanstack-router` and `ui-package-built-like-shared` `accepted`,
  `react-hook-form-and-i18next` stays not implemented until forms

**Interfaces:**

- Consumes: everything above.
- Produces: the routes `/` (Overview in the shell) and the not-found page for any other path;
  `renderRoute(path)` for later route tests; `AppShell` with an `Outlet`, which slice 3 moves under
  `/w/$slug`.

- [ ] **Step 1: Write the failing tests:**
  - `renderRoute('/')`: `shows the overview inside the shell` (one `h1` "Огляд", a `navigation` with
    the link "Огляд" marked `aria-current="page"`, the empty state).
  - `Sidebar`: `lists the coming-soon modules as text, not links, each with its badge` (no `link`
    named "Задачі"; "скоро" four times).
  - `Sidebar`: `closes the mobile panel after a link is followed` (the popover's `data-popover-open`
    is gone).
  - `AppHeader`: `holds the menu button, the language menu and the theme menu`.
  - `renderRoute('/nope')`: `shows the not-found page with a link home inside the shell`.
- [ ] **Step 2: Run** `pnpm --filter @atrium/web test`. Expected: FAIL. Commit as
      `test: cover the app shell and the routes`.
- [ ] **Step 3: Implement** the router (plugin options: `routesDirectory` `./src/app/routes`,
      `generatedRouteTree` `./src/app/route-tree.gen.ts`, `autoCodeSplitting`), the routes (each
      file only `export const Route = …` with a component from `@features/shell`), the shell (grid:
      header on top, sidebar and `main` below from `48rem`; below it the sidebar is `popover="auto"`
      opened by the header's "Меню" button), the pages; delete `features/health` and the env-free
      proxy.
- [ ] **Step 4: Update the docs** listed under Files.
- [ ] **Step 5: Verify** the whole list of `AGENTS.md` "Verification". Expected: every command
      exits 0.
- [ ] **Step 6: Check in the browser** (`pnpm --filter @atrium/web dev`): desktop and 390 px, light,
      dark and system, Ukrainian and English, keyboard only through the header menus and the
      sidebar, Escape and outside click on each popover, a reload with a stored dark theme (no light
      flash), `/nope`. Expected: as Review Focus says.
- [ ] **Step 7: Commit** as `feat: add the router and the app shell`, and the docs as
      `docs: describe the ui package, the routes and i18n`.
