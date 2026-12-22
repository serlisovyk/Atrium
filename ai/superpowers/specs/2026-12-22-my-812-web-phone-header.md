# Web: the header on a phone

**Behavior change (the header below 48 rem).** At 48 rem and above nothing changes.

## One menu for the preferences

- In the header of the app, of the help and of the privacy text the three buttons «Мова», «Тема»,
  «Доступність» are one button «Мова та вигляд» (`en`: "Language and appearance") with an icon.
- It opens a menu: the group «Мова» (Українська, English), the group «Тема» (Системна, Світла,
  Темна) and, under them, the item «Доступність».
- The current language and theme are checked (`menuitemradio`). Choosing one applies it at once,
  closes the menu and returns the focus to the button.
- «Доступність» closes the menu and opens the same dialog as the wide header; closing the dialog
  returns the focus to the menu button.
- Keys are those of every menu: arrows, `Home`, `End`, `Enter`, `Escape`, across both groups.
- The sign-in pages keep the three separate buttons.

## Room

- No element of the header overlaps another or leaves the screen from 320 px.
- When there is no room for the logo, the word "Atrium" goes first, then the mark.
- When the buttons still do not fit (a running timer at 320 px, the timer together with the
  connection sign on a phone, a timer running for hours, a larger text size), the buttons of the
  right side take a second row and the header grows.
- The gaps between the buttons and the sides of the account button are smaller, and below a width of
  21 rem the buttons are compact, as before.
- A menu taller than the screen (a phone held sideways) scrolls.
- After a choice in any menu the focus is on its button.
