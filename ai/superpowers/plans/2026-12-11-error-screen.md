# Error screen and reload on a stale bundle

**Goal:** MY-579, behavior in the spec of the same name. Web only; nothing in `apps/api` or
`packages/shared`. The issue decides everything, there are no open questions.

## How it is built

- **`ErrorPage`** (`pages/error-page`, after `not-found-page`): presentational. Props `onRetry`; an
  `h1`, a text, a `Button` of `@atrium/ui` and a `ButtonLink` to `ROUTES.HOME`. Texts in a new
  `errorPage` group of the `uk` and `en` locales; styles in its CSS Module (same grid as the
  not-found page, buttons in a row that wraps).
- **`RouteError`** (`app/components/route-error`): the router's `defaultErrorComponent`, takes
  `ErrorComponentProps`. It owns the logic: `reset()` then `router.invalidate()` on retry;
  `console.error` of the error in an effect keyed on the error; the stale-bundle reload (below). It
  renders `ErrorPage`. It is a default, so every route gets it, and it stays inside the match that
  failed, which keeps the layout around it.
- **The tab title is untouched.** `TitleHost` (`InnerWrap`) and `getPageHead` already give the error
  title for a match with status `error`; `RouteError` does not set a title. A test proves it for a
  failed loader.
- **`isStaleBundleError(error)`** (`app/utils/is-stale-bundle-error`): pure, matches the messages of
  Chromium (`Failed to fetch dynamically imported module`), Firefox
  (`error loading dynamically imported module`), Safari (`Importing a module script failed`) and
  Vite (`Unable to preload CSS`).
- **`reloadOnce()`** (`app/utils/reload-once`): reads the stamp in `sessionStorage`, returns `false`
  when it is younger than `RELOAD_GUARD_MS` (10 s) or storage throws; otherwise writes the stamp,
  calls `window.location.reload()` and returns `true`. The key and the window are constants in
  `app/constants`.
- **`useReloadOnPreloadError`** (`app/hooks`): listens to `vite:preloadError`; `reloadOnce()` true →
  `event. preventDefault()` (Vite then does not rethrow); false → the event runs on and the router
  shows the error screen. Mounted by the root route component, which lives through every navigation.
- **In `RouteError`** an effect: `isStaleBundleError(error)` then `reloadOnce()`. Strict Mode runs
  it twice in development: the second call meets the stamp and does nothing.

## Tests (written first, seen red)

- `error-page.spec.tsx`: heading, text, retry button calls `onRetry`, home link is `/`, nothing
  technical shown.
- `route-error.spec.tsx`, over a small router whose route throws: shows the screen; the error is
  logged to `console.error`; retry renders the route again (it throws the first time only); a
  stale-bundle error reloads once, a second one within the window does not and shows the screen;
  another error never reloads; storage that throws does not reload.
- `is-stale-bundle-error.spec.ts`, `reload-once.spec.ts` (stamp, window, expiry, storage failure).
- `app/routes/error-screen.spec.tsx` over `renderRoute`: a failed workspace load shows the screen in
  the shell (the header stays), the tab title is the error title, «На головну» goes to `/`, retry
  after the API recovers shows the page.
- `use-reload-on-preload-error.spec.ts`: the `vite:preloadError` event reloads once and is not
  rethrown. A render error leaves the match status `success`, so the tab keeps the page title; only
  a failed load gets the error title.
- `locale-shape` already forces `uk` and `en` to hold the same keys.

## Files touched

- new: `pages/error-page/`, `app/components/route-error/`, `app/utils/is-stale-bundle-error/`,
  `app/utils/reload-once/`, `app/hooks/use-reload-on-preload-error/`, constants for the stamp.
- edited: `app/router.ts` (`defaultErrorComponent`), `app/routes/__root.tsx` (the hook), `uk.ts`,
  `en.ts`.
- `route-tree.gen.ts` does not change.

## Docs

- `ai/map/web/app.md`: one line on the error screen and the stale-bundle reload;
  `ai/map/web/folders.md` if it lists the folders touched. No rule changes (the pattern is the
  existing one); no decision record.

## Commits on the branch

1. `docs:` this spec and plan.
2. `feat:` the error screen: `ErrorPage`, `RouteError`, the locale keys, `defaultErrorComponent`;
   tests first.
3. `feat:` the reload on a stale bundle: the detection, `reloadOnce`, the preload listener; tests
   first.
4. `docs:` the map.

Verification: the commands of `AGENTS.md`; by hand, desktop and 390 px, both schemes, keyboard and
mouse: stop the API for a loader failure, a temporary throw in a page, both buttons, the tab title;
`pnpm build` + `preview`: open a tab, rebuild with a changed chunk, go to a page not opened yet, see
one reload and the page.
