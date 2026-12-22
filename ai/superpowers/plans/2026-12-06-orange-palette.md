# Black, white and orange palette

**Goal:** MY-467: the colour tokens of `packages/ui` become black, white and orange (token names
stay, values change), a focus ring token replaces the accent fill as the ring colour, and text links
lose their underline until hover or focus.

**Decisions:** `visual-style-clarity-lucide-in-ui` fixed the teal palette; a new dated record
supersedes its palette line (the rest of that decision, shape and typeface, stays).

## Choices made in this plan

- **Border tokens.** The issue gives `#CFCFCB` (light) and `#262626` (dark) for "border". Against
  the page they are 1.3:1 and 1.4:1, so they cannot be the 3:1 boundary of fields
  (`ai/rules/css.md`). Plan: those values go to `--color-border-subtle` (cards, dialogs, menus,
  buttons), and `--color-border` (inputs, selects, the only cue of a control) gets a darker grey
  that passes 3:1: `#72726E` light, `#737373` dark.
- **Accent text, light.** `#C2410C` on the page `#E8E8E5` is 4.22:1 and on sunken `#DEDEDA` 3.84:1:
  below 4.5:1 for text. Recommended: `#B03608` (5.06 on the page, 4.61 on sunken, 5.00 on the soft
  tint). Dark `#FF8A3D` passes everywhere (7.3 to 9.0) and stays. Alternative: keep `#C2410C` and
  accept the miss on the page and in the hover or active states (breaks the issue's own rule 3).
- **Focus ring: a dedicated `--color-focus-ring`**, `#C2410C` light and `#FF7A1F` dark, used by the
  reset, the button, the fields, the menu and the transfer option instead of `--color-accent`. The
  fill orange `#FF6B1A` is 2.3:1 on the page and 2.9:1 on white, so it cannot be the light ring.
  `#C2410C` is 4.2:1 on the page and 3.8:1 on sunken, and still reads as orange. If accent text
  becomes `#B03608` the ring could reuse it; a role token keeps the two decisions apart.
  Alternative: no new token, the ring is `--color-accent-text`.
- **Soft tint:** `#FFE1CC` light, `#33190A` dark (orange hue, text on it passes 4.5:1).
- **Neutrals and states:** muted dark `#A3A3A3`, sunken `#DEDEDA` light and `#1C1C1C` dark, success
  light `#15693D` (the old `#1B7A48` is 4.36:1 on the page), dark `#5CCB8B` kept, danger kept
  (`#B3312A`, `#FF8F85`), backdrop `rgb(10 10 10 / 45%)` light and `rgb(0 0 0 / 70%)` dark, shadows
  the same recipe with a neutral `rgb(10 10 10)` instead of the green-black.
- **Avatar 1** is fixed to the old teal literals (`#d9f2ec` / `#0b5a53`, `#103b35` / `#86ebdc`), no
  longer a reference to the accent tokens; avatars 2 to 6 stay.
- **Links:** one base rule in `packages/ui/src/styles/reset.css`, an `a` rule plus
  `a:where(:hover, :focus-visible)` (element-level specificity, the second after the first), so
  every component class (`ButtonLink`, the sidebar item) keeps its own colour and
  `text-decoration: none`: `a` is accent text, weight 500, no underline; underline on hover and
  `:focus-visible`. The per-page `.link` classes that only repeat the accent colour are removed.
- **Not touched:** the logo and favicon (own issue), the avatar hues, spacing, shape.

## Author's decisions

The author confirmed the recommendations above (2026-12-06): the dedicated ( light, dark) replaces
wherever a ring is drawn; light accent text and links are (dark stays); / are and is / ; the other
values of this plan are accepted. A decision record supersedes the palette line of .

## Author's decisions

The author confirmed the recommendations above (2026-12-06): the dedicated `--color-focus-ring`
(`#C2410C` light, `#FF7A1F` dark) replaces `--color-accent` wherever a ring is drawn; light accent
text and links are `#B03608` (dark `#FF8A3D` stays); `#CFCFCB` / `#262626` are
`--color-border-subtle` and `--color-border` is `#72726E` / `#737373`; the other values of this plan
are accepted. A decision record supersedes the palette line of `visual-style-clarity-lucide-in-ui`.

## Contrast table

Computed with a small script (WCAG relative luminance). Text on the page, raised and sunken surfaces
(`E8E8E5` / `FFFFFF` / `DEDEDA` light, `000000` / `121212` / `1C1C1C` dark):

| Pair                     | Light              | Dark               |
| ------------------------ | ------------------ | ------------------ |
| text                     | 16.1 / 19.8 / 14.7 | 19.3 / 17.2 / 15.6 |
| text-muted               | 7.2 / 8.9 / 6.6    | 8.3 / 7.4 / 6.8    |
| accent-text (`#B03608`)  | 5.06 / 6.22 / 4.61 | 8.95 / 7.99 / 7.27 |
| accent-text (`#C2410C`)  | 4.22 / 5.18 / 3.84 | n/a                |
| accent-text on soft tint | 5.00               | 6.97               |
| on-accent on the fill    | 6.95               | 7.59               |
| success                  | 5.48 / 6.73 / 4.99 | 10.4 / 9.3 / 8.4   |
| danger                   | 5.05 / 6.20 / 4.59 | 9.5 / 8.5 / 7.7    |
| border (field, 3:1)      | 3.93 / 4.83 / 3.58 | 4.43 / 3.95 / 3.59 |
| focus ring (`#C2410C`)   | 4.22 / 5.18 / 3.84 | 8.06 / 7.19 / 6.54 |
| fill orange as ring      | 2.32 / 2.85 / 2.11 | n/a                |

## Tests

CSS has little to test. One test is worth its place: `packages/ui/src/styles/tokens.spec.ts` reads
`tokens.css`, resolves both halves of every `light-dark()` token and asserts the pairs of the table
(text, muted, accent text, success and danger at 4.5:1 on all three surfaces and on the soft tint;
on-accent on the fill; field border and focus ring at 3:1 on all three surfaces), plus that avatar 1
equals the old teal literals. It is the rule of `ai/rules/css.md` ("a contrast check for a new
colour") turned into a check that cannot rot. It starts red against the teal tokens (no
`--color-focus-ring`, ratios fail). The link style is not unit-tested: jsdom does not compute the
cascade, and a test of declared CSS text is a test of a styling class, which `testing.md` leaves
out. It is verified in the browser by the controller (computed `text-decoration` and `color` of a
link, of a `ButtonLink` and of the sidebar item, hover and Tab focus).

## Tasks

Commits on `my-467-orange-palette`, the whole suite green after each.

1. **Docs.** This plan (`docs:`).
2. **Tokens.** The token test, the new values, `--color-focus-ring` and its uses, avatar 1 fixed
   (`feat:`). Test first.
3. **Links.** The base rule in `reset.css` and the removal of the duplicated `.link` colour
   (`feat:`). No unit test, see above.
4. **Docs.** The decision record superseding the palette line of
   `visual-style-clarity-lucide-in-ui`, its index entry, and any rule or map line that names the
   teal accent (`docs:`).

## Verification

The checks of `AGENTS.md`. The controller walks every screen in both schemes (shell, sign-in and
sign-up, overview, members, settings, account, admin, logs, toasts, dialogs) at desktop width and
390 px, with the keyboard and the mouse.
