# @atrium/ui

🎨 The Atrium component library: design tokens, the light and the dark theme and the React
components the web app is built from (buttons, fields, dialogs, menus, toasts, charts and more).
Components are styled with CSS Modules; there is no UI kit and no utility CSS framework.

The package knows nothing about the product: no i18n, no router, no server state and no
`@atrium/shared`. Texts and data come in through props.

## 🔌 Use

`apps/web` depends on the package through `workspace:*` and takes three entries: `@atrium/ui` (the
components), `@atrium/ui/styles.css` (the tokens, the themes and the CSS of every component,
imported once by the app's stylesheet) and `@atrium/ui/testing` (browser stubs for the tests of an
app):

```tsx
import { Button, Dialog } from '@atrium/ui'
```

The stylesheet carries both themes; the app switches them with `data-theme` on `<html>`, and the
accessibility settings (contrast, underlined links, reduced motion) with `data-contrast`,
`data-links` and `data-motion`. Every component is also shown in its states, in both themes and
languages, at `/dev/ui` of the web dev server ([`apps/web`](../../apps/web/README.md)).

## 🚀 Scripts

Run from the repo root as `pnpm --filter @atrium/ui <script>`:

| Script          | What it does                                         |
| --------------- | ---------------------------------------------------- |
| `build`         | builds `dist/` (the JS and one stylesheet) with Vite |
| `typecheck`     | `tsc --noEmit`                                       |
| `test`          | Vitest once (`test:watch` keeps it running)          |
| `test:coverage` | the same tests with a coverage report in `coverage/` |

The web app runs and tests against the built package: run `pnpm build` after a fresh clone and after
a change here. Where each component lives: [the map of the packages](../../ai/map/packages.md).
