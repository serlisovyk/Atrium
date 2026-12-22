# Overview and members

**Goal:** MY-420: the overview with the workspace and its members, the members page (change a role,
remove, leave) and the sidebar items by role. Behavior: the spec of the same name.

**Decisions:** none new; `tanstack-query-for-server-state`, `own-components-and-css-modules` and
`relative-imports-inside-a-feature` apply.

## Choices made in this plan

- **The role matrix moves to `@atrium/shared`.** The web app needs the same rules as the API to hide
  an action, so `MANAGEABLE_ROLES`, `canRemoveMember` and `canChangeMemberRole` (renamed from
  `canRemove` and `canChangeRole`) leave `apps/api/src/modules/members` for
  `packages/shared/src/workspaces` (`constants`, `utils`), with their unit test; the API imports
  them from the package. A first refactor commit does it.
- **Feature `members`.** `members-service` (list, change a role, remove, leave), `members-query`,
  `hooks` (`useMembers`, the three mutations, `useMemberActions`), `member-list` (states and rows),
  `member-item`, `member-role-menu`, `member-confirm-dialog`, `members-overview` (the overview
  block), `leave-workspace-button`. Mutations invalidate the members query; leaving also invalidates
  the list of workspaces and drops the queries of the left workspace.
- **The open workspace for components.** `useWorkspace` in `features/workspaces` reads the loader
  data of the `/w/$slug` route (`getRouteApi`), so a page composes components without props and
  without a query of its own; `WorkspaceSummary` shows the name and the role of the viewer.
- **Role labels** are one `roles` block of the locales, used by the summary, the list and the menu.
- **Sidebar.** Items by role as in the spec. "Налаштування" and "Журнал" are "soon" items for owner
  and admin (`MANAGER_ROLES` in the layout constants): their pages are not built and a link to a
  missing page would be a dead end; the item is a visible promise like the modules. They become
  links in MY-421 and MY-437. `Sidebar` takes the `role`; `SidebarLink` and `SidebarSoonItem` are
  extracted.
- **No "Invite".** The overview of the spec has it for owner and admin; invite links are MY-422's
  API and a later web issue.
- **Confirmation** for remove and leave in one `MemberConfirmDialog` on the `Dialog` of
  `@atrium/ui`. Nothing is added to `packages/ui`.

## Tasks

Commits on `my-420-overview-members`; each one with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Role matrix in shared.** Move and rename, the API on the shared code (`refactor:`). The unit
   test moves with it and is red until the code is there.
3. **Overview.** The members service, query and list, `useWorkspace`, `WorkspaceSummary`,
   `MembersOverview`, the overview page, the texts (`feat:`). Test first: the overview as owner,
   admin and member (members with roles, no actions), the pending and the error states.
4. **Members page.** `ROUTES.MEMBERS`, the route, the page, the role menu, the removal and the leave
   with their confirmation (`feat:`). Test first: the actions each role gets, a role change request,
   a removal, a failed action, leaving the workspace.
5. **Sidebar.** The role prop, "Учасники" and the two soon items by role (`feat:`). Test first: the
   sidebar spec for owner, admin, member and guest.
6. **Docs.** `ai/map.md` (cut elsewhere to stay under 12288 bytes) (`docs:`).

## Verification

The checks of `AGENTS.md`. No browser run by the agent; the controller opens the app at 390 px and
desktop width in both schemes.
