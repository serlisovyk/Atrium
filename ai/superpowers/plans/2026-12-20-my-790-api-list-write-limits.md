# Limits on the projects and members of a workspace

**Goal:** MY-790. The spec is `ai/superpowers/specs/2026-12-20-my-790-api-list-write-limits.md`.
Author's decisions (2026-12-20): projects and members of a workspace get a write limit like MY-738;
the board is an exception with a dated record and no pagination. No open question; the pattern is
`LABELS_PER_PROJECT_MAX` of MY-738.

## The values

Same reasoning as MY-738: several times the real use, small enough that a whole list stays a cheap
response. Projects: 100 per workspace (a team or a study group keeps a dozen; the sidebar lists them
all). Members: 200 per workspace (a member row is a name and a role; the assignee picker and the
members screen load them whole).

## The paths that create a membership

`MembersRepository.insertOwner` (the first member of a new workspace, nothing to cap) and
`insertMember`, reached only through `MembersService.join`, whose only caller is
`InviteLinkService.accept`. One check in `join` covers every path. It runs inside the transaction of
the accept, after the "already a member" read, so a repeated click adds nothing and is not refused,
and a refusal rolls back before the link is spent.

## Changes

1. **Shared**: `PROJECTS_PER_WORKSPACE_MAX`, `WORKSPACE_MEMBERS_MAX`, the codes `PROJECTS_LIMIT` and
   `WORKSPACE_MEMBERS_LIMIT`, exported from the index.
2. **API**, test first (e2e on the fake Prisma: limit minus one → ok; at the limit → `409` with the
   code and nothing saved; rows of another workspace do not count; existing `404`/`401`/`403` stay;
   a member who joins again at the limit is not refused): `countOfWorkspace` in `ProjectsRepository`
   and `MembersRepository`, an `assertUnderLimit` in `ProjectsService.create` (before the insert, in
   its transaction) and `MembersService.join`.
3. **Web**, specs first: `FORM_ERROR_KIND` entries, `toFormErrorKind` cases, texts in `uk` and `en`;
   the invite page shows the member limit text.
4. **Docs**: the board record in `ai/decisions/` with its index line, the codes in
   `ai/rules/api.md`, the exception list in `ai/rules/database.md`, the indexes of plans and specs.

## Verification

The checks of `AGENTS.md`; the integration suite on a throwaway Postgres; curl of create project and
accept at the limit minus one, at the limit, over it, a foreign workspace, no token; the browser at
desktop and 390 px, keyboard and mouse, both schemes, for the 409 text of the create-project form
and of the invite page.
