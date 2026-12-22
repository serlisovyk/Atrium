# Web: the file uploader and the avatar of the account

MY-556. Spec: `../specs/2026-12-22-my-556-web-uploader-avatar.md`. API and contract are unchanged.
Decisions: `s3-file-storage`, `uploads-are-confirmed-by-the-api`, `file-links-signed-by-the-hour`.

## Decisions

- The uploader is `shared/upload`: a service for the start and the confirmation, the XHR to the
  storage in a util (`fetch` reports no upload progress), one mutation hook with `uploadFile`,
  `cancelUpload`, `progress` and the text of the error. Its argument is the purpose, and the slug
  for a purpose of a workspace; it answers the confirmed file, and the caller does with it what it
  needs.
- Cancel is one `AbortController` per upload, aborted also on unmount.
- The client check is the request schema of `@atrium/shared`, so the limits have one home.
- The session is patched, not invalidated: its query function refreshes the tokens. The lists are
  invalidated by the mutation's `meta`.
- `Avatar` takes `src: null` too, so a caller passes `avatarUrl` as it is; `AvatarStack` passes the
  `src` of its users on.

## Steps

1. `ui`: `Avatar` with `null`, `AvatarStack` with pictures.
2. `shared/upload`: the service, the check, the send to the storage, the hook, its texts.
3. `features/account`: set and remove in the service and the queries, `AvatarSettings`.
4. `avatarUrl` at every `Avatar` of a person, a spec for each.
5. The map and the rule of server state.

## Verification

- Specs first for each step; `pnpm verify`, `pnpm size`.
- Against a running API, database, Redis and storage in a real browser: an upload, a refusal before
  sending, a cancel, a storage error, a removal; keyboard and mouse, 390 px and desktop, both
  schemes and languages, axe.
