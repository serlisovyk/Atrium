# Access tokens page

**Behavior change (web).** A person creates, lists and revokes personal access tokens on a page of
their own. The API is `POST`, `GET` and `DELETE /api/v1/account/access-tokens` (spec
`2026-12-21-my-542-api-access-tokens.md`, decision `2026-12-21-personal-access-tokens`).

## The page

- `/account/access-tokens`, «Токени доступу» (en: «Access tokens»): a link in the account sidebar
  after «Безпека», the same narrow column and the one `h1` as the other account pages. The tab title
  is «Токени доступу · Акаунт · Atrium».
- Top to bottom: the list section «Токени» with its create button, then the section «Підключення».

## The list

- A token is a row: its name, the prefix (`atr_ab12…`), one badge per scope («Задачі · читання»),
  the expiry («Діє до 20 січ. 2027», «Без строку», «Прострочено 20 січ. 2027»), the last use
  («Востаннє використано» with date and time, or «Не використовувався»).
- A revoked token stays in the list, grey, struck through, with the badge «Відкликано», no expiry
  text and no revoke button. An expired token is grey too, with the badge «Прострочений» and
  «Прострочено …»; it can still be revoked.
- Loading: a skeleton list labelled «Завантаження токенів». Error: «Не вдалося завантажити токени»
  with «Спробувати ще раз». Empty: «Токенів поки немає» with a hint; the create button is the one in
  the section header, shown as soon as the list has loaded (one instance, so the dialog survives the
  first token filling the list).
- The list is paged (50 a page): «Показати ще» reads the next page and appends it.

## Creating

- «Створити токен» opens a dialog «Новий токен» with the fields:
  - «Назва» (text, 1–100 characters, focused on opening);
  - «Доступ»: a grid of five areas (account, workspaces, members, projects, tasks) with two columns,
    «Читання» and «Запис», and a button «Вибрати все» that turns into «Зняти все» when everything is
    checked. Checking «Запис» of an area checks its «Читання» too, and «Читання» of an area with
    «Запис» stays checked (the hint says «Запис включає читання»). At least one scope is required;
  - «Термін дії»: «Без строку», «30 днів», «90 днів», «Своя дата»;
  - «Дата завершення» (the date field of the app), shown only for «Своя дата», required then, today
    or later.
- The request sends the scopes as `area:read` / `area:write`. `expiresAt` is `null` for «Без
  строку», now plus 30 or 90 days for the presets, and for a custom date the end of that day
  (23:59:59.999) in the local time zone, as an ISO string.
- A field error shows under its field; an API error is the form-level alert.
- On success the dialog shows the secret once: a read-only field with the token, the warning «Токен
  показано лише раз. Скопіюйте його зараз: пізніше його не буде видно», «Копіювати» (a status
  «Скопійовано» after it, an alert when the clipboard refuses) and «Готово». The list already holds
  the new token.
- Closing the dialog by any way (the button, `Esc`, «Готово») drops the secret at once, not after
  the exit animation: it is in no component, no cache (the mutation has `gcTime: 0`) and no storage;
  opening the dialog again shows an empty form.

## Revoking

- «Відкликати» on a row opens a confirmation «Відкликати токен?» with the name in the text and the
  buttons «Скасувати» (focused) and «Відкликати». Confirming sends the request; the row becomes
  revoked when the list is read again. A failed request shows a toast «Не вдалося відкликати токен».

## The connection guide

- The section «Підключення» tells in two lines that a token works for AI clients over MCP only,
  shows the address `<origin>/api/v1/mcp` (built from the API base URL the app uses) and a config
  example for Claude Desktop and Claude Code with `"Authorization": "Bearer atr_…"`. The endpoint
  itself arrives with MY-544; the page does not call it.

## Keyboard and screen readers

- Everything is a real control: `Tab` reaches the create button, the dialog fields (the grid
  checkboxes are named «<area>: <column>»), the revoke buttons (named «Відкликати токен <name>»);
  `Esc` closes a dialog and returns focus to its opener. A status text («Скопійовано») is
  `role="status"`, an error `role="alert"`.
- At 390 px a row stacks its text, the grid keeps its two columns, the page has no horizontal
  scroll.

## Not in this task

Editing the scopes of a token (a new token is created), the MCP endpoint, last-use IP or client.
