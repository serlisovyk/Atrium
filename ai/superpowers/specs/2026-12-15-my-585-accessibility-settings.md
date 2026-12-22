# Accessibility settings

Spec for MY-585: the person turns on a larger text, higher contrast, underlined links and less
motion; the choice is kept in the account and in the browser. The tokens that answer the attributes
are in `ai/superpowers/specs/2026-12-15-my-584-a11y-tokens.md`.

## Today

`<html>` takes `data-contrast`, `data-links`, `data-motion` and a `font-size`, but nothing writes
them. The theme and the language are kept in the account and in `localStorage` and have menus in the
header.

## Behavior

### Settings

| Setting         | Values                                                            | Writes on `<html>`                       |
| --------------- | ----------------------------------------------------------------- | ---------------------------------------- |
| Text size       | «Стандартний» 100% (default), «Великий» 112%, «Дуже великий» 125% | `style="font-size: 112%"`, none for 100% |
| High contrast   | off (default), on                                                 | `data-contrast="more"`, none when off    |
| Underline links | off (default), on                                                 | `data-links="underline"`, none when off  |
| Less motion     | off (default), on; the OS setting is honoured whatever this says  | `data-motion="reduce"`, none when off    |

- A change applies at once, with no reload and no animation of its own.
- The scripts that read the reduced-motion media query (the drop animation of the board, the smooth
  scroll of the task list, the page transition types, the theme cross-fade) read one helper that
  also knows `data-motion`.
- **Reset** («Скинути») puts all four back to the default, removes the stored value from the browser
  and, signed in, saves the defaults on the account.

### Where it is stored

- Browser: one `localStorage` key, `atrium.accessibility`, written through the persisted store like
  the theme. A value that is missing, corrupt or not valid for a field falls back to that field's
  default. The attributes are written before the first render, so there is no flash.
- Account: `User.textSize` (`standard`, `large`, `xlarge`), `User.highContrast`,
  `User.underlineLinks`, `User.reduceMotion` (boolean), defaults `standard`, `false`, `false`,
  `false`. They are part of the public user answered by `GET /api/v1/account`, login, refresh and
  register.
- `PATCH /api/v1/account` accepts any of `name`, `language`, `theme`, `textSize`, `highContrast`,
  `underlineLinks`, `reduceMotion`; a missing field stays; at least one is required (400 otherwise);
  an invalid value is a 400 with `details` naming the field (`INVALID`); another field is ignored.
- A choice made signed in is applied at once and then saved with only the changed fields; a failed
  save keeps the choice in the browser. A choice made signed out stays in the browser only.
- On sign-in (login, register, refresh of a session) the account values replace the browser ones,
  like the theme.

### Screens

- **Settings block** (the same in both places): a group «Розмір тексту» of three radio cards, each a
  letter «A» of growing size with the name and the percent; three switches with an icon, a name and
  a line of explanation: «Високий контраст», «Підкреслювати посилання», «Менше анімацій» (its line
  says that the OS setting is always honoured); a «Скинути» button.
- **Header:** an icon button «Доступність» (`PersonStanding`) next to the language and theme
  controls, also in the help header and on the auth pages. Below 48 rem all three controls are icons
  only. It opens a dialog titled «Доступність» with the settings block and an «Інформація» link to
  the «Доступність» section of the help; the link closes the dialog.
- **`/account`:** a section «Доступність» after «Мова й тема», with the same settings block.
- **Keyboard:** everything is reached by Tab; the radio cards move with the arrow keys; a switch is
  a checkbox with `role="switch"` toggled by Space; the dialog closes on Escape and gives the focus
  back to the button.
- Texts in `uk` and `en`.

## Not in this task

- The «Доступність» help section itself (MY-588 wrote it) and a screen «Information about
  accessibility».
- A choice that follows the OS beyond what `prefers-contrast` and `prefers-reduced-motion` already
  do in CSS.
