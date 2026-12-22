# Logo, favicon and meta tags

**Goal:** MY-468: the "floor plan" logo (a top view of a building with a courtyard) as a component
in the header and on the auth screens, favicons and a web manifest, and the meta tags of
`index.html` (description, Open Graph, Twitter card, `theme-color`), plus `robots.txt`. The colors
are the tokens of `2026-12-06-orange-palette.md` and the record `visual-style-black-white-orange`.

**Decisions:** none new. No spec: the only observable change is that the brand text becomes the mark
plus the word, with the same accessible name.

## Choices (accepted)

The author accepted every recommended option (the first one of each).

1. **Where the logo component lives.**
   - Recommended: `apps/web/src/shared/components/logo/` (`Logo`: the mark and the word). Both users
     are in the web app, `APP_NAME` is a web constant, and `packages/ui` stays free of app
     knowledge.
   - Alternative: `packages/ui` (`Logo` with the word as a prop). It would be reusable by a second
     app, which does not exist, and the brand mark is not a generic component.
2. **The default language of the description.**
   - Recommended: English. The tags are static HTML read by crawlers and messengers, which do not
     run the i18n; English is the one language every preview understands. The `<html lang>` stays
     `uk` and is set at runtime by i18n.
   - Alternative: Ukrainian (the primary interface language), so a Ukrainian preview matches the
     app.
3. **`robots.txt` and the home page.**
   - Recommended: `Allow: /$` and `Disallow: /`: only the bare address is crawlable (a preview of a
     link to the app), every inner page is behind a login or a private link.
   - Alternatives: `Disallow: /` for everything (nothing to index, a messenger that honors robots
     may show no preview of the home link), or no `robots.txt` at all.
4. **How the PNGs are produced.**
   - Recommended: a one-off Node script in the scratchpad (not in the repo) drives Chromium of the
     installed Playwright (`playwright` is already a dependency of `apps/web` for e2e, the browser
     is in the local cache): it opens the SVG sources and screenshots them with a transparent
     background at 180, 192, 512 and 1200x630. Only the results are committed. The og source SVG is
     not kept, the image is small and simple to redraw.
   - Alternative: commit the og source SVG (and the script) under `apps/web` so the PNGs can be
     regenerated; it adds a tool the repo has to maintain for a file that changes rarely.
   - No tool is downloaded; if Chromium fails to start, the task reports it and commits no PNG.

## Choices made in this plan

- **Colors follow the theme.** The inline `Logo` SVG uses CSS variables, not fixed fills: the accent
  and the dark border are existing tokens; the tile and the walls differ from the text tokens
  (`#0A0A0A` and `#121212`, `#FFFFFF` and `#F5F5F4`), so two tokens are added to `tokens.css`:
  `--color-logo-surface` and `--color-logo-wall`.
- **Favicon SVG.** `favicon.svg` carries its own `prefers-color-scheme` media query (the file cannot
  see the page tokens) with the light and the dark values of the issue. `favicon-16.svg` is the
  simplified mark (no openings, a larger courtyard) linked with `sizes="16x16"`-style order after
  the main one.
- **PNG icons.** `apple-touch-icon.png` 180 px, `icon-192.png` and `icon-512.png` for the manifest,
  the light variant (a square tile), and `og-image.png` 1200x630 (the mark and the word on the dark
  tile color).
- **`theme-color`.** Two `<meta>` with `media="(prefers-color-scheme: ...)"`: `#e8e8e5` (the light
  surface) and `#000000` (the dark one). The manifest has the same `theme_color` and
  `background_color` of the light scheme.
- **Header and auth card.** `Header` replaces its inline mark and the brand text with `<Logo />`,
  and `AuthCard` its text brand likewise; the old `markCircle`, `markArch` and `markDot` styles go.
  The header change stays small (one element) so the rebase onto the sidebar task is simple.
- **Accessible name.** The word "Atrium" stays real text next to a decorative mark (`aria-hidden`),
  so existing queries by text keep working.

## Layout

- `apps/web/public/`: `favicon.svg`, `favicon-16.svg`, `apple-touch-icon.png`, `icon-192.png`,
  `icon-512.png`, `og-image.png`, `manifest.webmanifest`, `robots.txt`.
- `apps/web/index.html`: icon links, manifest, `theme-color` pair, description, Open Graph, Twitter
  card.
- `packages/ui/src/styles/tokens.css`: `--color-logo-surface`, `--color-logo-wall`.
- `apps/web/src/shared/components/logo/` (no props, no types file); used by `Header` and `AuthCard`.
- Docs: `ai/map/web.md` (the component, the `public/` files), `README.md` (a line), this plan with
  its index.

## Tasks

Commits on `my-468-logo-favicon`; each one with its tests, the whole suite green.

1. **Docs.** This plan (`docs:`).
2. **Logo component.** Tokens, `Logo`, the header and the auth card use it (`feat:`). Test first:
   `Logo` renders the word and a decorative mark; the header and the auth card spec show it.
3. **Icons and meta.** The SVGs, the PNGs, the manifest, `robots.txt`, `index.html` (`feat:`). Test
   first: a spec that reads `index.html` and `manifest.webmanifest` and checks that every linked
   file exists in `public`, the Open Graph set is complete, and both `theme-color` media are
   present.
4. **Docs.** `ai/map/web.md`, `README.md` (`docs:`).

## Verification

The checks of `AGENTS.md`. The controller opens the app in a browser: the tab icon at 16 px, the
header and the auth screens in both themes, the page source for the tags.
