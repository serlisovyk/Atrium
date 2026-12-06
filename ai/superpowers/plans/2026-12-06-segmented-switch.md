# Segmented switch

**Goal:** MY-474: the language and theme section of the account shows its choices as a segmented
switch with a sliding highlight instead of the two header menus. Behavior: the spec of the same
name. The header menus do not change.

**Decisions:** `own-components-and-css-modules` (the switch is an own component, no UI kit).

## Choices

- **Name and API.** `SegmentedSwitch` in `packages/ui`: `label` (the name of the group), `options`
  (`value`, `label`, optional lucide `icon`), `value`, `onChange(value)`, `isDisabled`. It is generic
  over the value (`Value extends string`), so `onChange` gets the option's own type and no cast is
  needed. `SelectField` is the same kind of control but keeps the native `disabled`; the boolean props
  of the package are `isX`, so the switch follows `Tooltip`.
- **Markup.** `role="radiogroup"` on a `div`, a native `input type="radio"` per option, all with one
  `name`. The checked state is the native one (`toBeChecked`, `checked` in the accessibility tree), so
  no `aria-checked` is repeated on a native radio. Tab enters the group at the checked radio, a second
  Tab leaves it: native roving behavior.
- **Arrows.** Arrow keys (all four) are handled in the group, with `wrapIndex`: the choice moves,
  wraps at the ends and the new radio takes focus. The native behavior is cancelled, so the result
  is the same in every browser and testable in jsdom, which has no native arrow navigation.
- **Where the highlight's position comes from.** No measuring: segments are equal-width columns, the
  highlight is one element of `1 / count` width moved by `translate`. The group carries two custom
  properties, `--segment-count` and `--segment-index`, set from the props (typed by an interface
  extending `CSSProperties`, no cast). It is the one inline style: the index is data, a class cannot
  express it. A `ResizeObserver` and `offsetLeft` were rejected: more code, a layout read per change,
  and the same result with equal columns. Pure CSS with `:has(:nth-child())` was rejected: it caps
  the number of options.
- **Motion.** The `translate` transition uses `--duration-layout`; off under
  `prefers-reduced-motion`. No new token.
- **Section.** `PreferencesSection` renders two switches (`LanguageSwitch`, `ThemeSwitch`) in place
  of the menus. They use the same hooks as the menus (`useSetLanguage`, `useSetTheme`, `useTheme`),
  so the selection is applied and saved the same way, with no save button. Group names reuse
  `preferences.language.label` and `preferences.theme.label`; no new texts. Theme options use the
  existing `THEME_ICONS`; the language options have no icons.

## Tasks

1. **Docs.** This plan and the spec (`docs:`).
2. **SegmentedSwitch.** Test first, in `packages/ui`: a radiogroup with a named radio per option,
   the value checked, a click reports the value, the arrows move and wrap, the highlight index
   follows the value, `isDisabled` blocks click and keys (`feat:`).
3. **Section.** Test first: the section holds the two switches, choosing a theme or a language
   applies it and saves it on the account like the menu does (`feat:`).
4. **Docs.** The maps (`docs:`).

## Verification

The checks of `AGENTS.md`. The controller runs the «Готово когда» cases in a browser.
