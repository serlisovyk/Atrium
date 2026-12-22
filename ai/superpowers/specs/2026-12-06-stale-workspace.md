# Stale workspace

Spec for MY-471: the web app follows the server when a member loses the workspace or changes role.

## Behavior

- When the window regains focus, the open workspace is read again. A new role shows without a
  reload: the owner sections of the settings (transfer, delete) and the manager buttons appear or
  disappear.
- When the server answers that the workspace or one of its resources (members, invites, log) is not
  found for this member, the app goes to `/` (the history entry is replaced) and shows the toast
  «Вас більше немає в цьому просторі» / «You are no longer in this workspace». The workspace is gone
  from the sidebar switcher and the workspace list.
- When the role drops to member while the settings are open, the screen goes to the workspace
  overview. A direct visit to the settings as a member still shows the not-found page.
- Nothing updates instantly: the refresh happens on focus (WebSocket events belong to the tasks
  phase).
