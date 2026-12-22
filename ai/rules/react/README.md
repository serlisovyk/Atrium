# React Rules

The web app is a single-page app behind a login: everything renders in the browser and the data
comes from the API. Why: decisions `vite-react-spa-over-nextjs`, `tanstack-query-for-server-state`
and `own-components-and-css-modules`. Layers: `ai/rules/architecture/`; code style:
`ai/rules/style/`; styles: `ai/rules/css.md`; interface texts and translations: `ai/rules/i18n.md`.

## Files

- [React: server state](server-state.md): queries, mutations, services, keys and the cache.
- [React: forms and UI state](forms-and-ui-state.md): forms over zod schemas, Zustand and the URL
  for UI state.
- [React: components, effects, hooks and accessibility](components.md): component shape, effects,
  hooks, accessibility.
