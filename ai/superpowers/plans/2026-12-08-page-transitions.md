# Page transitions

**Goal:** MY-483: a soft fade of the content column when the path changes, on the motion tokens of
MY-481 and the stable scrollbar of MY-486. Behavior: the spec of the same name.

**Decisions:** none new for `ai/decisions/`: it follows `ai/rules/css.md` (motion through the tokens,
the router in `tanstack-router`).

## Author's decisions

Answers from the issue (2026-12-08), final.

1. **`defaultViewTransition` in `createRouter`**, not per route or per link. Only `ContentColumn`
   animates, through its own `view-transition-name`; the transition of the root is off, so the header
   and the sidebar stay still.
2. **Path changes only.** A change of the search params alone runs no transition.
3. Without View Transitions the app behaves as now; under `prefers-reduced-motion: reduce` there is no
   transition.

## How it works

Checked against the installed `@tanstack/router-core` 1.171 (`startViewTransition` in `router.js`,
`ViewTransitionOptions` in `router.d.ts`):

- `defaultViewTransition` takes `true` or `{ types }`. `types` may be a function of
  `{ fromLocation, toLocation, pathChanged, hrefChanged, hashChanged }`; when it returns `false` the
  router commits the navigation without calling `document.startViewTransition`. That is how a search
  change is skipped, and how reduced motion is. A `pathChanged` flag exists, so no custom location
  comparison.
- The function is `getPageTransitionTypes`, in `app/utils`. It returns `['page']` when the previous
  location exists, the path changed and `prefers-reduced-motion: reduce` does not match; otherwise
  `false`. A missing `fromLocation` is the first load.
- The router honours `types` only where `:active-view-transition-type()` is supported; elsewhere it
  ignores them and runs a transition on every navigation, a search change included. So the option is
  on only where `CSS.supports('selector(:active-view-transition-type(a))')` is true: `getPageViewTransition`
  (`app/utils`) returns `{ types: getPageTransitionTypes }` there and `false` elsewhere, and those
  browsers navigate as now.
- Without `document.startViewTransition` the router just commits: no feature check of our own.
- The transition wraps only the commit, after the loaders have finished, so a slow page does not
  freeze the old one.

CSS (the type `page` scopes all of it, so the theme cross-fade keeps using the root as before):

- `ContentColumn` module: `view-transition-name: page-content` while a `page` transition is active
  (`:global(:root):active-view-transition-type(page) &`). The name is not permanent: an element with a
  name is a stacking context, and the column should not become one outside a transition. The name is
  `page-content`, not `content`: Stylelint reads `::view-transition-group(content)` as the deprecated
  HTML element.
- `reset.css` (the one place of global styles, next to the `::view-transition-group(root)` rule): in a
  `page` transition the old root image is hidden and the new one has no animation, so the header and
  the sidebar show the new page at once; `::view-transition-group(page-content)` has no animation (the
  column's height is the page's, a morph would stretch the old image); the old and new images of
  `page-content` fade with `--duration-base` and `--ease-standard`. Under `reduce` the token is `0ms`.
- Focus and scroll are untouched: the transition only paints snapshots, and the DOM is committed as
  before.

## Shared files

- `ai/map/web.md` and the two `README.md` indexes of
  `ai/superpowers/`.

## Tasks

1. **Docs.** This plan and the spec (`docs:`).
2. **Router option.** Test first: `getPageTransitionTypes` gives `['page']` for a path change and
   `false` for a search-only change, a first load and reduced motion; a navigation in jsdom calls a
   stubbed `document.startViewTransition` with those types on a path change and not on a search
   change; a navigation without `startViewTransition` still works. A browser without transition types
   (`CSS.supports` false) runs no transition on a path change. Then the function, the constant,
   `getPageViewTransition` and `defaultViewTransition` in `createAppRouter` (`feat:`).
3. **Fade of the column.** Test first (CSS specs): the `ContentColumn` module names the column
   `page-content` under the `page` type; `reset.css` turns the root off and fades `page-content` through the
   tokens. Then the CSS (`feat:`).
4. **Docs.** `ai/map/web.md`, the rule in `ai/rules/css.md` where the theme view transition is
   described (`docs:`).
