# Help section

Spec for MY-587: the web side only; no change to `apps/api` or `packages/shared`. This task builds
the mechanism and one stub section; the real texts are a later task.

## Routes

- `/help` is the home of the help, `/help/<section>` a section. Both open for everyone, with or
  without a session, by a direct link too. They live in a layout of their own, not in `_open`,
  `_auth` or `_shell`.
- An unknown section shows the not-found page inside the help layout.
- The tab title is `<section> · Довідка · Atrium`, or `Довідка · Atrium` on the home.
- The address may carry the search text: `/help/start?q=<text>`.

## Layout

- A header with the logo, the language and theme menus, and one button: «Увійти» (to `/login`)
  without a session, «До застосунку» (to `/`) with one. At 390 px the header has the menu button of
  the sidebar, as in the app.
- The sidebar lists the sections in the order of the table of contents, the open one is current. It
  starts with a search field. Collapsing and the mobile menu work as in the rest of the app.
- The text is on the right: the section title as the one `h1`, then the markdown text.

## Texts

- A section has one markdown file per language. A language without a file shows the Ukrainian text.
  The title comes from the table of contents, not from the file, which has no `h1`.
- The language switch changes the text at once.

## Search

- The text is matched, ignoring case, against the section titles and the subheadings (`##`, `###`)
  of the text in the current language. An empty text shows every section.
- The sidebar keeps only the sections that match. A match in a title is highlighted in the title; a
  match in a subheading is listed under its section, highlighted.
- No match shows a short «Нічого не знайдено» in the sidebar. The search text lives in the address
  (`q`, kept after 300 ms of typing, the address is replaced, not added to the history).

## Home

- An intro line, the «Почни тут» cards (three common questions, each a link to the section that
  answers it), then a card for every section (title, one line, a link).

## Entry points

- A «Довідка» icon button in the app header, next to the theme menu, opens `/help`.
- A «Довідка» link under the login form. No hotkey.
