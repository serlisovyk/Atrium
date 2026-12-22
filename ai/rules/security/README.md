# Security Rules

What every change keeps safe: the data of a user and of a workspace, the secrets and the logs. Why
the auth works as it does: decisions `own-jwt-auth` and `auth-tokens`. The real-time gateway is
decision `socket-io-with-redis-adapter`.

## Files

- [Security: isolation, real-time and workspace routes](isolation-and-realtime.md): scoping by the
  auth context, the socket rooms, workspace routes.
- [Security: invite links, server admin and roles](invites-admin-roles.md): invite links, the server
  admin, workspace and project roles.
- [Security: auth, secrets, logs and input](auth-and-input.md): tokens and sessions, secrets, logs,
  input and origin, the dependency audit, code and secret scanning, what is proposed.
- [Security: file uploads](file-uploads.md): types, images, keys and rows of uploaded files.
