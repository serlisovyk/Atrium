# Button as a link

**Goal:** MY-461: `Button` with an `href` renders an `<a>` with the same classes and variants, and
the web app has a router-aware button link on top of it, so `InviteGuestActions` stops carrying its
own copy of the button CSS. No new screen behavior: the two links look and navigate as before, so
there is no spec.

**Decisions:** none new; the author decided on 2026-12-06 that the prop is `href` on `Button` itself
(issue MY-461).

## Choices made in this plan

- **`ButtonProps` is a union.** `ButtonAsButtonProps` (`ComponentPropsWithRef<'button'>`, no `href`)
  and `ButtonAsLinkProps` (`ComponentPropsWithRef<'a'>` with a required `href`), both with
  `variant`. `Button` narrows on `'href' in props`, with no `as` cast. The link has no `type` and no
  `disabled`: the link props type has neither, so the compiler refuses them.
- **Styles.** `.button` already works on any element; the link adds `text-decoration: none`. The
  `:disabled` rules stay for the button. No new variant.
- **Router link: `createLink(Button)`.** The installed `createLink` accepts a component that takes
  `ref` and renders an element with `href`; React 19 passes `ref` as a prop, so `Button` needs no
  `forwardRef`. The result is `LinkComponent<typeof Button>`: `to`, `params`, `search`, client-side
  navigation, `variant` stays a prop.
- **Name and place of the router link (author, 2026-12-06): `ButtonLink` in
  `shared/components/button-link/`.**
  - Chosen: `ButtonLink` in `apps/web/src/shared/components/button-link/` (`index.tsx`,
    `button-link.tsx`), a new `shared/components/` folder next to `forms/`, `session/` for what
    several features share and that is not a form, a session part or config.
  - Alternative: `apps/web/src/shared/router/button-link/` (a folder for router-aware pieces; a name
    that says "router" and would hold future router helpers, but today it holds one file).
  - Alternative: in `packages/ui`. Refused: `ui` does not know the router (`ai/map.md`).
  - Name: `ButtonLink` says what it is (a link that looks like a button) and pairs with `Button`.
    Alternative `RouterButton` reads as a button that navigates, which is the opposite of the
    element it renders.
- **Other button-styled links.** Searched `<Link>` in `apps/web/src`: `AuthCard`, `MembersOverview`,
  `AccountPage` and `NotFoundPage` are text links (a `.link` class of their own, no button look),
  `SidebarLink` is navigation. Only `InviteGuestActions` moves.

## Layout

- `packages/ui`: `types/button.types.ts` (union), `components/button/button.tsx` and its spec,
  `button.module.css` (`text-decoration`).
- `apps/web/src/shared/components/button-link/` with its spec.
- `apps/web/src/features/invites/components/invite-guest-actions/`: uses `ButtonLink`; `.primary`,
  `.secondary` and the duplicated rules are removed from its CSS Module; a spec for it.
- Docs: `ai/rules/react.md` (a line: navigation that looks like a button is `ButtonLink`, not a
  styled `Link`), `ai/map.md` only if the new folder needs a row and the size limit allows it.

## Tasks

Commits on `my-461-button-link`; each one with its tests, the whole suite green.

1. **Docs.** This plan (`docs:`).
2. **`Button` as a link.** Union props, `<a>` branch, CSS (`feat:`). Test first: with `href` it is a
   link with `href`, `data-variant` and no `type`; without `href` it is a button as before (the
   existing specs).
3. **`ButtonLink` and the invite actions.** `createLink(Button)`, `InviteGuestActions` on it, CSS
   removed (`feat:`). Test first: `ButtonLink` navigates to a route with `search` without a reload;
   `InviteGuestActions` renders the register and login links with the `redirect` of the current
   location.
4. **Docs.** `ai/rules/react.md` and, if needed, `ai/map.md` (`docs:`).

## Verification

The checks of `AGENTS.md`. The controller checks the invite page in a browser: desktop and 390 px,
keyboard focus ring, both color schemes, the two links look like `Button` and keep the `redirect`.
