# Account section

Spec for MY-490: the account becomes a section with its own sidebar. The choices are in the plan
(`2026-12-08-account-section.md`).

## Pages

- `/account` «Загальне»: the profile (name), the language and the theme.
- `/account/security` «Безпека»: the password, «Вийти» (this device) and «Вийти на всіх пристроях».
- `/account/shortcuts` «Гарячі клавіші»: the whole list of keys, as in the `?` dialog.
- Each page has one `h1` with its name and a narrow column of content.
- `/admin/users` and `/admin/audit` keep their paths and their pages; they open inside the same layout.
  Their in-page links (to the account log, the users, the home page) are gone: the sidebar has them.
  A visitor who is not a server admin still gets the not-found page there.

## Account sidebar

- Left of the content, in the look of the workspace sidebar: an icon and a name per item, the open
  page marked as current, collapsing to icons with a tooltip, the toggle button at the bottom.
- Items: «Загальне», «Безпека», «Гарячі клавіші»; for a server admin also «Користувачі» and «Журнал
  акаунтів», after them. An ordinary user sees no admin item.
- Below 768 px the sidebar is a panel opened from the «Меню» button of the header, closed after a link
  is followed, as the workspace one.
- Collapsed or expanded is one setting for both sidebars: collapse in a workspace, open the account
  and it is still collapsed. `Ctrl+B` / `Cmd+B` toggles it here too.

## Header

- The user menu is gone. The avatar and the name are a link to «Загальне»; the link is there on every
  page with a header.
- «Вийти» is in «Безпека» and ends the session as before (the login page follows).
- `?` opens the shortcuts dialog from anywhere, as before. The account pages list the keys of the
  workspace actions as unavailable (no workspace is open).
- The language and theme menus stay in the header.

## Unchanged

- A visitor without a session is sent to the login and back to the address asked for.
- The workspace sidebar: its items, tooltips, keys and behavior.
