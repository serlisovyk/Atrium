# Error screen and reload on a stale bundle

Spec for MY-579: a failure of a page shows an Atrium screen, and a tab that outlived a deploy
reloads itself instead of breaking. Today the router's own English «Something went wrong!» is shown,
outside the design, with no way out.

## The error screen

- **When.** A component of a route throws while rendering, or a loader of a route fails (a `5xx`, no
  answer, a payload that fails its schema). A missing page or workspace is not this screen: it stays
  the not-found page.
- **Where.** In place of the failed route's content: the layout around it (the header, and the
  sidebar of a layout that did not fail) stays on the page. The tab title is the error title of the
  tab titles (`Щось пішло не так · Atrium`, `Something went wrong · Atrium`).
- **What it shows.** One `h1`, a short text and two actions, in the language of the interface. No
  technical detail of the error (message, stack) is on the screen.

| Element      | `uk`                                                                         | `en`                                                             |
| ------------ | ---------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Heading      | `Щось пішло не так`                                                          | `Something went wrong`                                           |
| Text         | `Сторінку не вдалося показати. Спробуйте ще раз або поверніться на головну.` | `The page could not be shown. Try again or go to the home page.` |
| Retry button | `Спробувати ще раз`                                                          | `Try again`                                                      |
| Home link    | `На головну`                                                                 | `Go home`                                                        |

- **Try again** clears the error and loads the route again (its loaders rerun): if the cause is
  gone, the page appears; if not, the screen is shown again. It is a button; Enter and Space work.
- **Go home** is a link to `/`.
- **Logging.** The error the screen caught is written to `console.error` once per error, so a later
  error reporter can take it from there.

## A stale bundle

After a deploy the files of the old build are gone, so a tab opened before it fails when it asks for
the chunk of a page it has not opened yet.

- **Detection.** A failed load of a route chunk reaches the app in two ways: the `vite:preloadError`
  event of the window, and an error that the router passes to the error screen (the messages of a
  failed dynamic import in Chrome, Firefox and Safari, and of a failed preload).
- **One reload.** Such a failure reloads the page once: the new build opens the page that was asked
  for. The reload is stamped in `sessionStorage` with the time. A second stale-bundle failure within
  ten seconds of the stamp does not reload again: the error screen is shown. After ten seconds a new
  failure may reload again.
- **No storage.** If `sessionStorage` is unavailable, no reload is made (a loop could not be ruled
  out) and the error screen is shown.
- Any other error never reloads the page.

## Not in scope

Sending errors to an external service (Sentry, later, with the observability of the API); an offline
screen; an update prompt («a new version is available») for a tab that has not failed; a boundary
around a smaller part of a page (a failed query inside a page already has `LoadError`).
