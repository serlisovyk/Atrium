# Smooth transitions

**Goal:** MY-481: motion tokens, smooth state changes of the controls, a cross-fade on a theme
change. Behavior: the spec of the same name.

**Decisions:** none new for `ai/decisions/`: the choices below follow `ai/rules/css.md` and the
visual style records, and the rule enforces them.

## Author's decisions

Answers from the issue, final.

1. **Tokens** in the tokens file: `--duration-state` 140 ms, `--duration-base` 200 ms,
   `--ease-standard`; under `prefers-reduced-motion: reduce` the durations are 0.
2. **Properties:** `color`, `background-color`, `border-color`, `box-shadow` on `Button` (all
   variants), `Menu` items, sidebar links, `TextField`, `PasswordField`, `SelectField`, text links,
   the avatar button of the header. Never `transition: all`.
3. **One point where the theme is written to the document**, used by the header menu, the account
   page and the system theme; `document.startViewTransition` for a cross-fade where it exists and
   `prefers-reduced-motion` is not `reduce`, otherwise an instant switch.
4. **Tests first:** a theme change calls a view transition when the API exists, changes the theme
   without it, and does not animate under `reduce`.

Other choices, taken without a question:

- **The point already exists.** `applyTheme` is the only writer of `data-theme`, called from the
  `useThemeStore` subscription; the header menu and the account page reach it through `useSetTheme`,
  the account preferences on login through `applyAccountPreferences`, all of them through
  `setTheme`. No new entry point: `applyTheme` itself gains the fade. A change of the OS scheme
  under «System» needs no script (`light-dark()`), so it is not routed anywhere; the author
  confirmed it stays without a fade («Да, без затухания»).
- **`applyTheme(theme, { animated })`.** The call in `main.tsx` before the first render passes
  `animated: false` (no fade of the first paint); the subscription uses the default, `true`. A theme
  equal to the attribute already set does nothing, so the account's own theme on login does not
  start a transition for nothing.
- **Reduced motion is read at the call** (`matchMedia`), not cached, so the OS setting takes effect
  without a reload. The tokens also go to 0 under `reduce`, which covers the CSS.
- **The fade length** is set once in the reset: `::view-transition-group(root)` runs for
  `--duration-base` with `--ease-standard`. The browser default (250 ms) is not used.
- **The focus ring is not transitioned.** An outline appears from `outline-style: none`, which does
  not interpolate, and a delayed ring hurts the keyboard user; `outline-color` is therefore left out
  of the list above.
- **The two existing transitions** (`SegmentedSwitch`, the sidebar width) move to `--duration-base`
  and `--ease-standard`; `--duration-layout` is removed (same 200 ms), and their own `reduce` blocks
  go, the tokens do it. The rule «transitions only through motion tokens» then holds everywhere.
- **Per component:** one `transition` declaration in the base rule of the component, so the variants
  and states only change values. States (hover, pressed, invalid) use `--duration-state`;
  `--duration-base` is for layout and the fade.

## Shared files

- `select-field.module.css` (MY-487): only the `transition` declaration in the existing `.select`
  rule.
- The two `README.md` indexes of `ai/superpowers/`: one line each.

## Tasks

1. **Docs.** This plan and the spec (`docs:`).
2. **Theme fade.** Test first: with `startViewTransition` stubbed the change goes through it;
   without it the attribute changes at once; under `reduce` the stub is not called and the attribute
   changes; the same theme and `animated: false` skip it. Then `applyTheme`, `main.tsx` (`feat:`).
3. **Motion tokens and state transitions.** Test first: the tokens file has the three tokens and a
   `reduce` block that zeroes both durations; no module has `transition: all` or a duration that is
   not a token. Then the tokens, the reset fade length and the component modules (`feat:`).
4. **Docs.** `ai/map/packages.md`, `ai/rules/css.md` (`docs:`).

## Verification

The checks of `AGENTS.md`; by hand in the browser: hover, press and focus on buttons, menu items,
sidebar links and fields; the theme fade from the header menu and from the account page; desktop and
390 px, light and dark, the keyboard; «reduce motion» emulated.
