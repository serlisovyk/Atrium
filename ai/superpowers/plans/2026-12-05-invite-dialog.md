# Invite dialog

**Goal:** MY-424: owner and admin create an invite link from the web app, copy it, see the active
links and revoke one. Behavior: the spec of the same name. The API is MY-422's; the
`/invite/<token>` page is MY-425.

**Decisions:** none new; `tanstack-query-for-server-state` and `own-components-and-css-modules`
apply.

## Choices made in this plan

- **Feature `invites`.** `invites-service` (create, list, revoke), `invites-query` (key
  `['workspace', slug, 'invites']`), `hooks` (`useInvites`, the two mutations, `useInviteRoles`),
  `invite-button` (the button and its dialog), `invite-form`, `invite-link`, `invite-section` and
  `invite-list` with `invite-item`. Mutations invalidate the invites query.
- **Who sees what.** `useInviteRoles` is `MEMBER_ROLES` filtered by `MANAGEABLE_ROLES[role]` of
  `@atrium/shared`: the role choice of the form and the rule "no roles, no button and no list" in
  one place. Nothing is hard-coded.
- **Where the list lives.** A section "Активні запрошення" under the members on the members page,
  not in the dialog: the dialog is for one creation and the token it shows is gone when it closes.
  The section renders for owner and admin only, and its query is not even sent for a member or a
  guest (which the API would answer with `403`).
- **The button.** `InviteButton` stands next to the heading on the members page and in the members
  block of the overview. `MembersOverview` takes an `actions` slot and the page fills it, so
  `members` does not import `invites` while `invites` reuses the confirmation of `members`.
- **Select field.** The form needs three choices and `shared/forms` has only text-like fields. A new
  `select` field type (a `SelectField` of `@atrium/ui` over a native `<select>`, `options` in the
  field config, labels as i18n keys) is added once, per the forms rule; the invite form is a
  `<Form>`.
- **Form values are strings.** A native select gives strings, the request has numbers and `null`.
  The form schema keeps `role` as `memberRoleSchema` and the other two as strings; `toInviteRequest`
  maps them and parses the result with `createInviteRequestSchema`, so the contract stays the one in
  `@atrium/shared`. The field array is a function of the roles (`buildInviteFields`), because the
  role options depend on the viewer.
- **The token shown once.** The dialog's content holds the creation mutation and reads the link from
  its `data`: `Dialog` unmounts its content when closed, so the token leaves memory with it. The
  link is `${window.location.origin}/invite/<token>`; the list never shows a link.
- **Copy.** `navigator.clipboard.writeText` through a `useCopyText` hook: a polite status
  "Скопійовано" on success, an alert on failure. The link also sits in a read-only field to select
  by hand.
- **Revoke confirmation** reuses `MemberConfirmDialog`, exported from `@features/members`.
- **Test stub.** `stubMembersApi` also answers the invites routes (an in-memory list), so a page
  that renders the section never meets an unanswered request.

## Tasks

Commits on `my-424-invite-dialog`; each one with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Select field.** `SelectField` in `packages/ui`, the `select` type in `Form` (`feat:`). Test
   first: the field spec, a select case in the form spec.
3. **Create a link.** Service, query, `useInviteRoles`, the creation mutation, button, dialog, form,
   link with copy, the button on the overview and the members page, the texts (`feat:`). Test first:
   the roles in the choice by viewer, no button for a member or a guest, the request body, the link
   shown, the copy with a mocked `navigator.clipboard`.
4. **List and revoke.** The section, the list with its states, the revoke with confirmation
   (`feat:`). Test first: an invite row, the empty, error and retry states, revoke only after the
   confirmation, the row gone afterwards, no section for a member.
5. **Docs.** `ai/map.md`, `README.md` if it lists web screens (`docs:`).

## Verification

The checks of `AGENTS.md`. No browser run by the agent; the controller opens the app at 390 px and
desktop width in both schemes.
