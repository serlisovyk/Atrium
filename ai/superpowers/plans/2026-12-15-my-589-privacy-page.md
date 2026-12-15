# Privacy page

**Goal:** MY-589. Behavior is in `../specs/2026-12-15-my-589-privacy-page.md`. The mechanism is the help one
(`2026-12-14-my-587-help-section.md`): markdown per language read with `import.meta.glob`, the `Markdown` renderer. No new
decision record: the page uses `react-markdown-single-renderer` and the open layout of the help.

## Author's answers (issue, 2026-12-15)

1. Same markdown mechanism as the help, no copy of the loader; `/privacy` is open without a session.
2. No line about deleting an account (MY-634, MY-635 are not done; MY-635 adds it).
3. The contact has no new env variable: «зверніться до власника простору або адміністратора сервера».
4. The date of the last change is a constant next to the texts, formatted for the current language.
5. Links: the footer of login and registration, the account page, the help.

## Choices made in this plan

- **The loader is generalised, not copied.** `getLocalizedText(texts, name, language)` (the `../content/<language>/<name>.md`
  lookup and the `uk` fallback) moves to `shared/i18n/utils`; `getHelpText` stays as a one-line caller over `HELP_TEXTS`, so
  the help is unchanged. `useHelpLanguage` becomes `useCurrentLanguage` in `shared/hooks` (the help and the privacy page
  both need the current `Language`).
- **`features/privacy`** holds `PRIVACY_TEXTS` (glob), `PRIVACY_UPDATED_AT` (`YYYY-MM-DD`), the content files and `PrivacyText`
  (`h1`, the date through `formatCalendarDate`, the text). `pages/privacy-page` renders it.
- **`PrivacyLayout`** is a `BaseLayout` with `HelpHeader` and no sidebar; the routes are `privacy.tsx` (the layout) and
  `privacy/index.tsx`, like the help. `ROUTES.PRIVACY` is `/privacy`.
- **Links:** `AuthCard` footer (rendered only for login and registration and the pages that have the footer), `AccountPage`
  (a paragraph under the preferences), `HelpHome` (under the sections). One `PrivacyLink` would be a duplicate of a
  plain router `Link`; each place uses `Link` with `t('privacy.link')`.
- **Facts differ from the issue text in two places, the code wins:** a session stores no device (only times), and no
  clean-up of expired tokens, invites and reset links exists yet, so the page says it is not there yet.
- **Out of scope:** a cookie banner, terms of use, a data export, the line about deleting an account.

## Commits (each with its test, written first and seen red)

1. `docs:` this plan and the spec.
2. `refactor:` the loader and the language hook move to `shared/i18n`; the help tests stay green, new tests for the two.
3. `feat:` `/privacy`: route, layout, feature, page, texts and the tests (opens without a session, both languages, the
   date, every storage key named).
4. `feat:` the three links, each with its test.
5. `docs:` the web map, the security rule line, the README line, the indexes of plans and specs.

## Verification

The six checks of `AGENTS.md`; by hand on my own web server and API (ports 5589 and 3589): `/privacy` signed out and signed
in, `uk` and `en`, desktop and 390 px, keyboard and mouse, both themes, the three links; every fact of the text checked
against the code while writing.
