# Invite page

**Goal:** MY-425: the page `/invite/<token>` lets whoever opens an invite link join the workspace, signed
in or not, and a newly registered person lands in it with the role of the link. One shared page for an
invalid link. Behavior: the spec of the same name. The API is MY-423 (`2026-12-05-invite-accept.md`).

**Decisions:** none new; `queries-layer-and-api-query-keys`, `session-area-and-components-folder` and
`route-guards-in-the-router` shape the feature.

## Choices made in this plan

- **The route is open to everyone.** `routes/_open.tsx` is a pathless layout with `AuthLayout` and no
  guard, `_open/invite.$token.tsx` is its child. `_auth` cannot hold it (a signed-in visitor is sent
  home) and `_shell` cannot (a guest is sent to login). The page shows the card of the guest or of the
  signed-in visitor by the session query; it decides nothing about who may open the route.
- **Return to the link: the `redirect` search param that login already has.** `requireSession` sends a
  guest to `/login?redirect=<href>` and `LoginForm` returns there through `resolveRedirect` (open
  redirects are already refused). Register gets the same param (`registerSearchSchema`, `RegisterForm`
  returns through `resolveRedirect`); the footer link of `AuthCard` (login to register and back) carries
  the `redirect` of the current page, so a person who switches between the two keeps the way back.
  Alternatives: a `sessionStorage` key (survives nothing the URL does not, invisible, shared between tabs)
  and a `?invite=<token>` param (a second mechanism next to `redirect`). The URL param is the smallest
  piece and already tested.
- **Joining needs one click, also after signing in.** The guest returns to the link, sees the same card
  (name, role) as a signed-in person and presses "Приєднатися". Alternative: join by itself on return
  (needs a flag in the URL so that a plain visit never joins by a mere page view; the explicit click also
  lets a person who logged in to the wrong account notice). After joining or registering the person goes
  straight to `/w/<slug>`, never through `/` and "Створіть простір".
- **An already-joined member goes straight in.** The preview is public and does not know the caller, and
  an exhausted one-use link answers `404`, yet joining again by the same link is a `200` for a member. So
  for a signed-in visitor the route's `beforeLoad` (`redirectInviteMember`) asks the preview first; only
  when it answers `404` does it call accept once: `200` is a member and the route redirects to the
  workspace, `404` is a dead link for them too and the page shows the invalid-link page. A non-member
  never joins this way: the API rolls the membership back when the link is not active. Known limit: a
  member who opens a link that is still active sees the card, and the button takes them to the workspace
  with nothing changed. An alternative is a preview that knows the caller (optional auth on a public
  route, a change of the API of MY-423); not worth it for this case.
- **Invalid is a state of the query.** Same as the reset page: a `404` of the preview, and a `404` of
  accept (the link died between the preview and the click, the accept mutation invalidates the preview and
  the refetch answers `404`), end on the invalid-link page, which the page hands to the feature as a node
  (`invalidLink`). The preview query has `retry: false`.
- **One home for the invalid-link page.** `pages/invalid-link-page` is reused; its "remembered the
  password? Log in" footer belongs to the reset link only, so it shows with `hasLoginLink`.
- **Optional footer of `AuthCard`.** The invite card has its own actions and no footer link, so the three
  footer props become one optional group (a union type); the other cards keep passing all three.
- **Link actions.** The guest's two actions are links (navigation), not buttons: "Зареєструватися" styled
  like a primary button and "Увійти" like a secondary one, in a CSS Module of the feature; no new `ui`
  component for one place.
- **Route param.** A small wrapper reads `Route.useParams()` and passes `token` to the page, as the reset
  route does; the page props are `pages/types/invite-page.types.ts`.

## Layout

- `packages/shared`: unchanged (`invitePreviewResponseSchema`, `acceptInviteResponseSchema` exist).
- `apps/web/src/shared/config`: `API_ROUTES.invitePreview(token)` and `inviteAccept(token)`,
  `API_QUERY_KEYS.invite(token)`.
- `apps/web/src/features/invites/`: `invitesService.preview` and `accept`; `queries/`
  (`useInvitePreviewQuery`, `useAcceptInviteMutation`, the `invitePreviewQueryOptions` the route also
  loads); `hooks/use-join-invite/` (accept and navigate to the workspace); `utils/redirect-invite-member/`;
  `components/invite-screen/` (the states), `invite-guest-actions/`; `testing/stub-invite-link-api.ts`.
- `apps/web/src/features/auth/`: `registerSearchSchema`, `redirect` in `RegisterForm`, the footer of
  `AuthCard` carries it; exports `readSession` for the route guard of the invites feature.
- `apps/web/src/pages/invite-page/`, `pages/types/invite-page.types.ts`.
- `apps/web/src/app/routes/_open.tsx`, `_open/invite.$token.tsx`, `_auth/register.tsx` (search),
  `route-tree.gen.ts`.
- Locales `uk` and `en`: `invite.*`.
- Docs: `ai/map.md` (the route, `/invites/:token` row stays as is), this plan and spec with their indexes.

## Tasks

Commits on `my-425-web-invite-page`; each one with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Return to the link after registering.** `registerSearchSchema`, `RegisterForm` and the `AuthCard`
   footer carry `redirect`, the footer becomes optional (`feat:`). Test first: register returns to the
   `redirect` and refuses a foreign one, the footer links carry it, the card without a footer.
3. **Invite page.** Config paths, service, queries, the guard, the join hook, screen, guest actions, page,
   routes (`feat:`). Test first: the service and queries (preview, `404`, accept, `404`); the route
   scenarios: a signed-in visitor joins, a guest registers by the link and joins, a guest logs in by the
   link, a member of an exhausted link goes straight in, an invalid link for a guest and a signed-in
   visitor, a link that dies before the click, a failed join keeps the card; the screen (a failed
   preview with retry).
4. **Docs.** `ai/map.md` (`docs:`).

## Verification

The checks of `AGENTS.md`. The controller runs the page in a browser against a real server: desktop and
390 px, keyboard, both color schemes, a guest registering by the link, a signed-in joining, a member
reopening the link, a revoked link.
