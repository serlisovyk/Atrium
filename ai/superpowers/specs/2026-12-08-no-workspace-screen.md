# The screen without a workspace

Spec for MY-489. The screen a person sees at `/` when they belong to no workspace (`NoWorkspacePage`).

## What it shows

- One `h1` «Створіть простір» / "Create your workspace".
- Under it a line of explanation: «Простір — спільне місце для проєктів, задач і документів команди.» /
  "A workspace is where your team keeps projects, tasks and documents."
- The create form as before (name field, «Створити» / "Create"); creating, errors and the redirect to
  `/workspaces/<slug>` do not change.
- Under the form a link «Налаштування акаунта» / "Account settings" to `/account`.

## Layout

The column (`--text-width-narrow`) sits in the middle of the content area, horizontally and vertically,
as the sign-in screens do. At 390 px it takes the width of the area and stays centered vertically. The
header and the absent sidebar do not change.
