# Workspace address

Spec for MY-470: the web address of a workspace is `/workspaces/<slug>`, as the API resource is
`/api/v1/workspaces/:slug`. It changes the `/w/<slug>` addresses named in the earlier web specs.

## Behavior

- The overview, the members, the settings and the log open at `/workspaces/<slug>`,
  `/workspaces/<slug>/members`, `/workspaces/<slug>/settings` and `/workspaces/<slug>/log`.
- The sidebar, the workspace switcher, the open of the last workspace from `/` and the return after
  a login or a registration use the new address.
- An old address `/w/<slug>` or `/w/<slug>/<nested path>` goes to the same path under `/workspaces`,
  with its query (`?page=2`) and hash kept. The old address is replaced in the history, so the back
  button does not return to `/w/...`.
- A visitor without a session who opens an old address is sent to the login with that address, and
  after the login lands on the new one.
- An unknown nested path under a workspace still shows the not-found page inside the workspace
  shell.
