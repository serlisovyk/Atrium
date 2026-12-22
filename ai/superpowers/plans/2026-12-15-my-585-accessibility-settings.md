# Accessibility settings

**Goal:** MY-585, spec `ai/superpowers/specs/2026-12-15-my-585-accessibility-settings.md`. Shared
contract, one Prisma migration and the account endpoint in `apps/api`, the store, the settings block
and the entry points in `features/preferences` and `app/layout`. No author decision is open.

**Decisions:** `zod-schemas-in-shared-package` (the contract starts in `packages/shared`),
`own-components-and-css-modules` (no UI kit: the switch and the cards are the feature's own),
`shared-schema-file-per-resource`.

## Author's answers (2026-12-15)

- Account: four `User` fields by the theme pattern: `textSize` (an enum for 100, 112 and 125%),
  `highContrast`, `underlineLinks`, `reduceMotion`; shared schemas, a migration, the existing
  account endpoint; `atrium.*` keys through the storage for the first paint, no flash, like
  `theme-store` and `applyTheme`.
- Text size is its own group of three radio cards with a letter «A» of different sizes, not
  `SegmentedSwitch`.
- The header gets an icon button «Доступність» beside the theme and language controls; at 390 px all
  three are icon-only; it is on the auth pages (`AuthLayout`) too; it opens a `Dialog` with the same
  settings, and `PreferencesSection` of `/account` gets a «Доступність» part.
- On sign-in the account values override `localStorage`, like the theme.
- «Інформація» in the dialog links to the «Доступність» section of the help.

## Choices made in this plan

- **Enum names.** A Prisma enum value cannot start with a digit, so `TEXT_SIZE` is
  `standard | large | xlarge` (100 / 112 / 125%); the percentages live in one web constant.
- **One store, one key.** `useAccessibilityStore` (Zustand `persist`, `safeStorage`, key
  `atrium.accessibility`) holds the four values, as `useThemeStore` holds the theme. A stored value
  is parsed per field with a fallback, so one bad field does not drop the others. «Скинути» sets the
  defaults and then clears the key.
- **Writing the attributes.** `applyAccessibility` writes `style.fontSize` and the three attributes
  on `<html>`; the store subscribes to it and `main.tsx` calls it before the first render, next to
  `applyTheme`.
- **Saving.** `useSavePreferences` takes the new fields; `useSetAccessibility(changes)` applies and
  saves only the changed fields; `useResetAccessibility` applies the defaults and saves all four.
  `applyAccountPreferences` copies the four values from the signed-in user.
- **One reader of the motion setting.** `isMotionReduced()` in `shared/utils` is true for the media
  query or `data-motion="reduce"`. It replaces the four direct reads (`REDUCED_MOTION_QUERY` leaves
  `features/preferences`).
- **The switch is a checkbox with `role="switch"`** inside a `<label>` row, drawn with CSS; the
  cards are radio inputs inside labels, so the arrow keys come from the browser. Both are the
  feature's own components: they know the accessibility settings' look only, so they do not go to
  `@atrium/ui`.
- **One settings block, two homes.** `AccessibilitySettings` renders the cards, the switches and
  «Скинути»; the dialog (`AccessibilityDialog` with its header button `AccessibilityButton`) and
  `AccessibilitySection` both use it.
- **Header order:** help, language, theme, accessibility, user link. The help header and the auth
  pages get the button too.
- **The header must fit at 125% and 320 px.** A fifth control overflows `HeaderFrame` at 125% on 390
  px, so the header becomes an inline-size container: below 21 rem its controls take the compact
  height, below 19 rem the logo is hidden. The thresholds are in `rem` of a container query, which
  scales with the text size (a media query does not).
- **Text size cards** are three columns while their container is 24 rem or wider and rows (letter,
  name, percent) below it, so a long name never breaks inside a word at 125% on a phone.
- **Texts that describe the behaviour move with it:** the help section «Доступність» and the privacy
  page (the new storage key and the account fields) in `uk` and `en`.
- **Info link:** `HelpTopicLink` gets an optional `onClick`, so the dialog can close on it (on
  `/help` the layout does not change and the dialog would stay open).

## Tasks (commits)

1. `docs:` this plan and the spec.
2. `feat:` the account fields: `TEXT_SIZES` and the schemas in `packages/shared`, the Prisma model
   and migration, the public user select, the swagger text, the API tests; the web fixtures follow
   the type.
3. `feat:` the store, `applyAccessibility`, `isMotionReduced`, the hooks, the account sync (test
   first).
4. `feat:` the settings block, the dialog and its button in the headers and the auth layout, the
   account section, the compact header, the texts (test first).
5. `docs:` README, the maps, the CSS rule, the help and privacy texts, this plan.

## Manual check

API on its own port and throwaway Postgres and Redis: `PATCH /account` with each field, a bad value
and an empty body (400), no token (401), the values back on `GET /account` and on login. Browser
(desktop and 390 px, light and dark, keyboard and mouse): the dialog on the login page and in the
header, text 125% at 390 px (sidebar, header, board), reload with no flash, «Скинути», the values
after login.
