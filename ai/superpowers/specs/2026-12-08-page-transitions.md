# Page transitions

Spec for MY-483: moving to another page fades the content column. The choices are in the plan
(`2026-12-08-page-transitions.md`).

## Moving between pages

- A navigation that changes the path (overview, members, settings, audit log, account and the rest)
  fades the content column from the old page to the new one, in a short time.
- The header, the sidebar and the page background stay still: only the column fades. The active
  sidebar link changes at once.
- The new page appears after its data has loaded, as before; the fade starts then.

## No transition

- A change of the search params only (the audit log pager, a later task address) changes the content
  at once, as before.
- The first load of the app, a reload, a refetch and an invalidation run no transition.
- With the system setting «reduce motion» every navigation is instant.
- A browser without View Transitions navigates as before.

## What does not change

- Focus and scroll position after a navigation are what they were without the transition: the
  transition only paints, it moves neither.
- Routes, texts, sizes and colours do not change; the theme still cross-fades as before.
- A browser that has View Transitions but cannot tell a path change from a search change (no
  transition types) navigates as before, with no transition at all: one that also fired on a search
  change would break the rule above.
