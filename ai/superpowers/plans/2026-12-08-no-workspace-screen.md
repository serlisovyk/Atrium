# The screen without a workspace

**Goal:** MY-489: center the create-workspace screen and give it a way into the account. Behavior: the
spec of the same name.

## Author's decisions (2026-12-08, final)

- Link text «Налаштування акаунта» / "Account settings", to `ROUTES.ACCOUNT`.
- The explanation line under the heading, texts in the spec.

Nothing is left to decide in the plan; no stop for approval.

## Choices made in this plan

- Only `pages/no-workspace-page` and the two locale files change. The page adds a `<p>` and a `Link`
  (`ROUTES.ACCOUNT`); no new component, since nothing else repeats it.
- Centering in the page's own CSS: `.main` of the layout is a grid, so the page takes
  `place-self: center`; its width stays `--text-width-narrow`.
- Locale keys are grouped under `workspaces.create`: `description` and `accountLink`.
- The link is a plain text link (the global `a` style).

## Steps

1. Tests first (red): the screen has the explanation line and a link to `/account` in uk and en;
   creating still works. Then the markup, the CSS and the keys, one `feat:` commit with its tests.
2. Docs: only what turns out wrong (the maps do not describe this screen).
3. Verify: the checks of `AGENTS.md`; the browser at desktop and 390 px, light and dark, keyboard.
