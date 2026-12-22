# Notification settings screen

**Behavior change (web).** A person turns a notification type off or on on a page of their own. The
API is `GET` and `PUT /api/v1/account/notification-preferences` (spec
`2026-12-21-my-595-notification-preferences.md`).

## The page

- `/account/notifications`, «Сповіщення» (en: «Notifications»): a link in the account sidebar after
  «Гарячі клавіші», the same narrow column and the one `h1` as «Безпека». The tab title is
  «Сповіщення · Акаунт · Atrium».
- Groups, each a `section` named by an `h2`, in this order; a type is a row with its name, a
  one-line hint and a switch:
  - «Задачі»: «Призначення» (`task_assigned`), «Зміна статусу» (`task_status_changed`), «Новий
    коментар» (`task_commented`);
  - «Згадки»: «Згадка в коментарі» (`comment_mention`);
  - «Доступ»: «Додавання гостем до проєкту» (`project_guest_added`);
  - «Для адміністраторів»: «Прийняте запрошення» (`invite_accepted`), shown only to an owner or an
    admin of at least one of their workspaces (the role comes from the list of workspaces). Everyone
    else does not see the group, its title included; the type keeps its saved value.
- A switch is on when the type is enabled. Its name is the type's name, its description is the hint.

## Saving

- Turning a switch saves at once, with no button. The switch changes on the click (optimistic).
- The request sends **every** type of the last `GET`, in its order: the toggled one with its new
  value, all the others, hidden ones included, with their current values.
- If the request fails, the switch returns to its previous value and a toast «Не вдалося зберегти
  налаштування» is shown. The other switches are untouched.
- After the answer the list is read again, so the screen shows what the server has.

## States

- Loading: a skeleton list with the label «Завантаження налаштувань сповіщень».
- Load error: «Не вдалося завантажити налаштування сповіщень» with «Спробувати ще раз»; the retry
  loads again.
- No empty state: the API always lists every type.

## Keyboard and screen readers

- A switch is a native checkbox with `role="switch"`: `Tab` reaches it, `Space` toggles it, the
  focus ring shows in both schemes. Its accessible name is the type's name, its description is the
  hint.
- The page is the same at 390 px: a row wraps its text and keeps the switch at the end.

## The `Switch` component of `@atrium/ui`

A labelled on/off switch: `label`, optional `description`, `isChecked`, `onChange(isChecked)`,
optional `isDisabled`. It has a section in `/dev/ui`: on, off, disabled, with a hint, a long text.

## Not in this task

Channels (email, push), per-project settings, «turn all off», the existing accessibility switches
(they keep their own component).
