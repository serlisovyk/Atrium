# Component showcase of packages/ui

**Goal:** MY-644: the behavior of `../specs/2026-12-14-my-644-ui-showcase.md`.

**Decisions:** `own-components-and-css-modules`, `ui-package-built-like-shared`, `tanstack-router`;
none reversed.

## Author's answers (2026-12-14)

- The path is `/dev/ui`; the route loads the page lazily and only when `import.meta.env.DEV`; no
  Storybook, no new dependency, no DSL of our own.

## Choices made in this plan

- **Keeping the code out of `dist`: a lazy import behind the DEV check, not a route-file ignore
  pattern.** The route is `routes/dev/ui.tsx`; its `component` is a React
  `lazy(() => import.meta.env.DEV ? import('@pages/ui-showcase-page') : Promise.reject(...))` (the
  router's `lazyRouteComponent` logged a React `use()` error in the dev server next to the plugin's
  own code splitting). Vite replaces `import.meta.env.DEV` with `false` in a build and the dead
  `import()` is dropped with its whole module graph (spiked: a marker string of the page is not in
  `dist`; checked again on the final build, and against a control build without the guard). An
  ignore pattern in the router plugin was rejected: it makes `pnpm build` regenerate the committed
  `route-tree.gen.ts` without the route, so the file would change on every build and flip between
  dev and build.
- **The route stays in the committed route tree**; `beforeLoad` throws `notFound()` when not `DEV`,
  and `notFoundComponent` is `NotFoundPage` (as `admin.tsx` does), so in production `/dev/ui` is a
  plain not-found.
- **Where the code lives:** the page `pages/ui-showcase-page` only composes the feature
  `features/ui-showcase`: the toolbar, the section list and one component per section (a folder
  each, like every unit), the sample data in `constants/`. Nothing outside the lazy import reaches
  them.
- **Theme and language without side effects:** the toolbar uses `applyTheme` (preferences) and
  `i18n.changeLanguage` directly, not `useSetTheme` / `useSetLanguage` (they save to the account);
  an effect restores both on unmount. The widths are a wrapper with `max-inline-size`.
- **Strings:** the showcase's own labels and headings are English literals, a dev tool outside the
  product copy; one line in `ai/rules/react/components.md` says so. Sample text is in `uk` and `en`
  in a constant keyed by language; real product strings (close, retry) go through `t`.
- **Kept in step by a test:** `SHOWCASE_SECTIONS` lists the component names each section covers; a
  spec compares them with the components `@atrium/ui` exports at runtime. The rule «a new
  `packages/ui` component also goes into the showcase» goes into `ai/rules/react/components.md`.

## Tasks (commits)

1. `docs:` this plan and the spec.
2. `feat:` the route and the page with toolbar and the section list; tests first: the page renders,
   the toolbar switches theme, language and width, the coverage test, the route test (DEV renders,
   not DEV is not-found), with the first sections (button, fields).
3. `feat:` the remaining sections, a few commits grouped by kind (inputs, overlays, display,
   charts); each section is covered by the render test through the coverage list.
4. `docs:` the web map (route, feature folder), `README.md`, the rule line, the indexes of plans and
   specs.
5. Verify by hand: the built `dist` has no marker string; the dev server at desktop and 390 px,
   keyboard and mouse, both themes.
