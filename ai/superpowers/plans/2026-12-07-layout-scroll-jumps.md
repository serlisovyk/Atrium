# Layout Scroll Jumps Plan

**Goal:** the page does not shift sideways when the vertical scrollbar appears or goes away, and the
sidebar animation shows no horizontal scrollbar.

**Spec:** none: no behavior changes, only the layout stops jumping. Branch
`my-486-layout-scroll-jumps`, issue MY-486.

## Author's answers (MY-486)

- `scrollbar-gutter: stable` on the scroll root.

## Causes

1. The page scrolls on the viewport (`html`). A page without scroll has no scrollbar and a page with
   one has it, so the width of the content changes by the scrollbar width on every switch.
2. The content track of `BaseLayout` is `1fr`, whose minimum is `auto`. While
   `grid-template-columns` animates, the content is wider than the track and the page scrolls
   sideways. Below `48rem` the column is not declared at all (an implicit `auto` track).

## Design

- `packages/ui/src/styles/reset.css`: `html { scrollbar-gutter: stable; }`. The gutter is reserved
  also when the page does not scroll, so the width never changes. Global styles live only there
  (`ai/rules/css.md`).
- `base-layout.module.css`: the content track is `minmax(0, 1fr)` in the wide layout, expanded and
  collapsed, and the one column below `48rem` is declared as `minmax(0, 1fr)` too.
- `plain-layout.module.css`: the single column is declared as `minmax(0, 1fr)`.
- `overflow-x: clip` on `.main` only if the manual check still shows a horizontal bar.

## Tests first

A bug that a jsdom test cannot render, so the stylesheets are read as text, like `tokens.spec.ts`
does for the tokens:

- `reset.spec.ts` (`packages/ui`): `html` reserves the scrollbar gutter.
- `base-layout.css.spec.ts` and `plain-layout.css.spec.ts` (`apps/web`): no grid track is a bare
  `1fr`.

Seen red first, then the fix in the same commit. The jump itself and the sidebar animation are
checked by hand in the browser (desktop and 390 px, both themes, both layouts).

## Shared areas with the parallel tasks

MY-480 (`packages/ui` tokens, button and menu styles, `sidebar-link.module.css`) and MY-488 (the
`SidebarLink` tooltip, shortcuts): this task touches neither. It edits `reset.css` (not a token
file), `base-layout.module.css` and `plain-layout.module.css`, and this plan with its line in the
plans index.

## Steps

1. Plan (this commit).
2. The three tests, the gutter and the tracks, one `fix:` commit.
