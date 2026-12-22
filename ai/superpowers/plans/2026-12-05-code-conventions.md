# Code Conventions from the UI Base Review Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development
> (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apply the author's review of MY-396 (2026-12-05) to the whole codebase and record every
remark as a rule, so it is not repeated: MY-402.

**Architecture:** No behaviour changes except the zod validation of stored preferences. Task 1
writes the rules and the process change; tasks 2–5 bring the code in line, one area each, on stacked
branches `my-402-<k>-<slug>`.

**Tech Stack:** ESLint (typescript-eslint options), Vitest, CSS nesting, zod, Zustand, TanStack
Router.

**Spec:** none: a refactor with one behaviour change (stored values validated by zod). The author's
remarks and answers are listed under Global Constraints; they are final.

## Global Constraints

The author's remarks, each a rule from now on (task 1 writes them into `ai/rules`):

1. **TDD without a red commit.** The test is still written first and seen failing, but it is
   committed together with the code that passes it: no separate `test:` commit.
2. **Blank lines.** Consecutive declarations are separated by a blank line
   (`const { t, i18n } = useTranslation()` ⏎⏎ `const currentLanguage = …`); only a run of one kind
   (refs, `useId`) may stay together.
3. **One-line guards.** An `if` whose body is a single `return`, `continue` or `break` is one line
   without braces: `if (storedLanguage) return storedLanguage`.
4. **One-line callbacks.** A callback that is one call is an arrow without braces:
   `onSelect={() => setLanguage(language)}`; `afterEach(cleanup)` passes the function itself.
5. **Named constants in `constants/`.** Numbers, selectors and option objects get a named constant
   in the unit's `constants/<name>.constants.ts` (`POPOVER_OFFSET`, `MENU_ITEM_SELECTOR`).
6. **Props live in the shared `types/` of the feature or package** (author's choice):
   `types/<unit>.types.ts` plus `types/index.ts`; a component file holds no `interface`. A union of
   literals is its own `type` there (`type ButtonVariant = 'primary' | 'secondary' | 'ghost'`).
   Props that are only `children` use `PropsWithChildren` and need no interface.
7. **Component re-exports are `index.tsx`** (author's choice); other folders keep `index.ts`.
8. **Every unit has its own folder**: a component, a hook, a utility, a store
   (`menu/use-menu/use-menu.ts`, not `menu/use-menu.ts`). Pure helpers live in `utils/<name>/`.
9. **`&&` for conditional JSX:** `{description && <p>…</p>}`, not `? … : null`; a number is compared
   explicitly (`count > 0 &&`).
10. **CSS nesting.** Modifiers, states, pseudo-classes and `@media` are nested in their selector
    with `&`; no top-level `.button[data-variant='primary']` and no top-level `@media` block that
    repeats selectors.
11. **Tokens grouped.** In `:root`, a blank line separates groups (colours, shadows, radii, type,
    spacing, sizes).
12. **Lengths in `rem`** (tokens), not `ch`.
13. **Stored data is validated by zod.** A value read from `localStorage` passes a zod schema; an
    unknown value falls back to the default.
14. **Store selectors are named hooks** next to the store (`useTheme()`, `useSetTheme()`); a
    component never writes `useThemeStore((state) => state.theme)`.
15. **Module augmentation lives in a `.d.ts`** next to what it augments (`register.d.ts` like
    `i18next.d.ts`).
16. **Fonts come in through CSS** (`@import` in the app's stylesheet), not a JS import.
17. **The app shell is `app/layout/`, pages are `app/pages/`** (author's choice); `features/` holds
    features only.
18. **`vitest.setup.ts` sits in the package root** next to `vitest.config.ts` (author's choice);
    test helpers stay in `testing/`.

Also: behaviour stays as it is (both schemes, both languages, menus by keyboard, the 390 px
sidebar).

## Review Focus

1. Stored `atrium.language` = `"de"` or `atrium.theme` = `{"state":{"theme":"pink"}}`: the app
   starts with the default, no throw, and the value is overwritten on the next choice.
2. CSS nesting compiles to the same cascade: the open trigger keeps its look under the pointer, the
   primary hover still brightens, the header buttons stay square below `48rem`.
3. The font still loads from our own origin after the move to a CSS `@import` (no CDN, no 404 on the
   `woff2`), in `pnpm dev` and in `pnpm build` + preview.
4. After the move to `app/layout`, the import direction stays `app` → `features` → `shared`.
5. The menu split keeps focus handling: arrows wrap, Home/End, Escape returns focus to the trigger.

---

### Task 1: Rules and process (branch `my-402-1-plan`, with this plan)

**Files:** `AGENTS.md`, `ai/workflow.md`,
`ai/rules/{testing,definition-of-done,style,react,css,architecture}.md`,
`ai/prompts/{orchestrator,task}.md`, `ai/linear-task-template.md`, `ai/decisions/` (new record +
index, old record's status).

- [ ] **Step 1:** New decision `2026-12-05-tests-commit-with-code.md` superseding
      `2026-12-04-vitest-tdd-and-limited-e2e.md`: restates everything still in force (Vitest, no
      globals, test-first, integration tests outside `pnpm test`, the limited Playwright set) and
      changes one thing: the failing test is committed with its code. Rejected: the red `test:`
      commit (the author finds red-only commits noise; test-first is checked in review by running
      the test against the parent commit). Old record → `superseded by …`, index updated.
- [ ] **Step 2:** Replace "committed on its own as `test:`" in `AGENTS.md`, `ai/workflow.md`,
      `ai/rules/testing.md`, `ai/rules/definition-of-done.md`, `ai/prompts/{orchestrator,task}.md`,
      `ai/linear-task-template.md` with constraint 1.
- [ ] **Step 3:** Constraints 2–18 into their home: 2–5 and 13, 15 → `style.md`; 6–8 → `style.md`
      "Files and names" (rewrite the line "A type has its own `<name>.types.ts`" and the `index.ts`
      line); 9, 14 → `react.md`; 10–12, 16 → `css.md`; 17, 18 → `architecture.md` (web layers table:
      `app/layout`, `app/pages`). One line each, within `ai/rules/docs.md` limits.
- [ ] **Step 4:** `pnpm format:check` exits 0. Commit
      `docs: plan the code conventions from the ui review` (plan) before
      `docs: record the code conventions from the ui review` (rules).

### Task 2: Tooling (branch `my-402-2-tooling`)

**Files:** `eslint.config.js`, `packages/ui/{vitest.config.ts,vitest.setup.ts,vite.config.ts}`,
`packages/ui/src/testing/vitest.setup.ts` (moved), `apps/web/{vitest.config.ts,vitest.setup.ts}`,
`apps/web/src/shared/testing/vitest.setup.ts` (moved), `apps/api` sources (constraints 2–4 only).

- [ ] **Step 1:** ESLint: `@typescript-eslint/no-confusing-void-expression` with
      `{ ignoreArrowShorthand: true }`; `@typescript-eslint/restrict-template-expressions` with
      `{ allowNumber: true }`; `curly` stays off (Prettier owns layout). `pnpm lint` exits 0.
- [ ] **Step 2:** Move both setup files to the package root, update `setupFiles` and their imports
      (aliases, not `../`); `afterEach(cleanup)`. `pnpm test` exits 0 with the same counts (ui 23,
      web 31).
- [ ] **Step 3:** Constraints 2–4 across `apps/api/src`, `packages/shared/src`, the root configs and
      `packages/ui/vite.config.ts` (blank line between `externalPackages` and `isExternal`).
- [ ] **Step 4:** Six checks exit 0. Commit
      `build: move the vitest setup to the package root and relax two lint rules`,
      `style: apply the blank line and guard rules`.

### Task 3: `packages/ui` (branch `my-402-3-ui`)

**Files:** everything under `packages/ui/src`.

**Interfaces:** the package's public exports (`Badge`, `Button`, `EmptyState`, `Menu`, `MenuItem`,
`MenuItemRadio`, `VisuallyHidden`, `installBrowserStubs`) keep their names and props. New exported
type: `ButtonVariant`.

- [ ] **Step 1:** `src/types/{button,empty-state,menu,menu-item,menu-item-radio}.types.ts` +
      `index.ts` (constraint 6); `Badge` and `VisuallyHidden` take `PropsWithChildren`.
- [ ] **Step 2:** Barrels of component folders → `index.tsx` (constraint 7).
- [ ] **Step 3:** Menu layout: `menu/{menu.tsx,menu.module.css,menu.test.tsx,index.tsx}`,
      `menu/menu-item/`, `menu/menu-item-radio/`, `menu/use-menu/`, `menu/place-popover/`,
      `menu/constants/menu.constants.ts` (`MENU_ITEM_SELECTOR`, `OPEN_STATE`, `POPOVER_OFFSET`,
      `POPOVER_OPTIONS`). `wrapIndex` → `src/utils/wrap-index/wrap-index.ts` with its own test
      (`wraps past the end to 0`, `wraps below 0 to the last index`, `keeps an index in range`),
      written first.
- [ ] **Step 4:** Split `useMenu`: `usePopoverPlacement()` (start/stop autoUpdate, cleanup on
      unmount) and `useMenuKeyboard(panelRef)` (item list, focus, `onKeyDown`); `useMenu` composes
      them and keeps its return shape. `placePopover` becomes: options from the constant, one
      `async` update that awaits `computePosition` and sets `left` / `top` with `${x}px`, passed to
      `autoUpdate` as `() => void update()`. `menu.test.tsx` stays green unchanged.
- [ ] **Step 5:** Constraints 9–12 in every component and in `tokens.css`; `EmptyState`
      `.description` max width becomes a token `--text-width-narrow: 22.5rem`.
- [ ] **Step 6:** Six checks exit 0. Commits `refactor: split the menu into its own units`,
      `refactor: move the ui props into types and nest the css`.

### Task 4: `apps/web` preferences, i18n, router, font (branch `my-402-4-web-preferences`)

**Files:** `apps/web/src/shared/i18n/**`, `apps/web/src/features/preferences/**`,
`apps/web/src/app/{router.ts,register.d.ts}`, `apps/web/src/main.tsx`,
`apps/web/src/app/styles.css`, `apps/web/package.json` (`zod: catalog:`).

**Interfaces:** `readStoredLanguage(): Language | null`;
`detectLanguage(stored: Language | null, browserLanguages: readonly string[]): Language`;
`getCurrentLanguage(code: string): Language` in `shared/i18n/get-current-language/`;
`useTheme(): Theme`, `useSetTheme(): (theme: Theme) => void` in `theme-store/`; `languageSchema`,
`storedThemeSchema` in each unit's `schemas/`.

- [ ] **Step 1 (test first, one commit with the code):** `read-stored-language.test.ts`
      `returns null for a language it does not know` (stored `"de"`); `theme.store.test.ts`
      `ignores a stored theme it does not know` (stored `{"state":{"theme":"pink"},"version":0}` →
      `system`); `get-current-language.test.ts` `matches a region code` (`en-US` → `en`),
      `falls back to the default` (`de` → `uk`). Then zod schemas replace `isTheme` and the `find`.
- [ ] **Step 2:** `LanguageMenu` uses `getCurrentLanguage(i18n.language)`; `ThemeMenu` uses
      `useTheme` / `useSetTheme`; one-line `onSelect`; `apply-theme.ts`, `set-language.ts` go into
      their own folders (constraint 8); `menu-trigger` props into `features/preferences/types/`.
- [ ] **Step 3:** `declare module '@tanstack/react-router'` → `src/app/register.d.ts` (a
      `router.d.ts` beside `router.ts` is taken for its output and dropped from the program).
- [ ] **Step 4:** `src/app/styles.css` imports `@fontsource-variable/geologica` and
      `@atrium/ui/styles.css`; `main.tsx` imports only that stylesheet. Check Review Focus 3 in the
      browser (network tab: `woff2` from the dev origin).
- [ ] **Step 5:** Six checks exit 0. Commits
      `feat: validate the stored language and theme with zod`,
      `refactor: tidy the preferences, the router types and the font import`.

### Task 5: App layout and pages (branch `my-402-5-layout`)

**Files:** `apps/web/src/features/shell/**` →
`apps/web/src/app/layout/{app-shell,app-header,sidebar}`,
`apps/web/src/app/pages/{overview-page,not-found-page}`, `apps/web/src/app/constants/` (`APP_NAME`,
modules), `apps/web/src/app/types/`, the routes that import them, `ai/map.md`, `README.md`.

- [ ] **Step 1:** `git mv` the shell; props into `app/types/`; component barrels `index.tsx`;
      aliases updated; `features/shell` removed. All moved tests pass unchanged.
- [ ] **Step 2:** Constraint 10 in every web `.module.css` (`@media` inside `.header`, `.sidebar`,
      `.shell`, `.trigger`); same rendering at 320, 390 and 1280 px.
- [ ] **Step 3:** `ai/map.md`, `README.md` structure; `ai/rules/architecture.md` if task 1 missed a
      path.
- [ ] **Step 4:** Six checks exit 0; browser: both schemes, both languages, menus by keyboard,
      sidebar at 390 px (opens, Escape, outside click, link). Commits
      `refactor: move the shell to the app layout`,
      `style: nest the media queries of the web modules`, `docs: map the app layout`.
