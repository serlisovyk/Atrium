# Page transition flicker

**Goal:** MY-649: a page change fades once; the old content does not come back for a frame at the
end. No spec: the behavior was already «one smooth fade» (`2026-12-08-page-transitions.md`), this
fixes a bug in it. The change is one CSS rule in `packages/ui/src/styles/reset.css` and the test
that pins it.

**Decisions:** none is touched (`tanstack-router` is only read: no router option changes).

## Author's answers

- The fix is chosen after the diagnosis and goes into code without a separate approval while the
  transition stays smooth. Stop and ask only if the fix removes the animation or the skeletons, or
  changes the router globally (`pendingMs` and the like). This fix does neither.

## Diagnosis

Seen on the demo data in headless Chromium (frame log of `requestAnimationFrame` with the computed
opacity of `::view-transition-old/new(page-content)`, a CDP screencast for the pictures), with and
without a slow network (latency 150-300 ms, 200-400 KB/s).

- One `document.startViewTransition` per navigation, type `page`; the router calls it when the
  loaders are done, so on a slow network the old page stays live (the sidebar link already active)
  until then. Not a flicker.
- The crossfade itself runs once: old goes 1 to 0, new goes 0 to 1 over `--duration-base`.
- **The frame after it:** the opacity of the old snapshot is `1.2e-8` at the last animated frame and
  `1` in the next one, while the view transition is still active (`::view-transition-*`
  pseudo-elements exist for one more frame). The screencast shows it: the whole old page flashes
  over the finished new page for one frame, then the transition ends. That is the «old comes back»
  of the issue.
- **Cause:** the content group had `animation: none`. The shorthand also resets
  `animation-fill-mode` to `none`, and the UA rule makes `::view-transition-old/new` inherit the
  fill mode from the group (`both` by default). With no fill the finished fade-out stops holding its
  end value, so the old image is `opacity: 1` again until the transition is torn down.
- **Toggles:** the transition off (reduced motion) has no flicker, which places the bug in the
  transition and not in the skeletons or the loaders; no `pendingComponent` or `pendingMs` is set,
  so the router timers play no part; adding `animation-fill-mode: both` to the group alone, with
  everything else unchanged, removes the last frame (old stays `0` until the end).
- **Not a cause, left as is:** when the data arrives while the fade is running, the skeleton of the
  new page is replaced by the data inside the new snapshot (seen in a fast local run). It is the
  page loading, not the transition; the issue asks for the old to go and the new (skeleton or data)
  to come in once, which holds.

## Fix

In the page block of `reset.css`, the group of `page-content` takes `animation-name: none` instead
of `animation: none`: the group still does not move or resize, and the fill mode stays `both`, so
the old snapshot holds `0` and the new one `1` until the transition ends.
`::view-transition-new(root)` keeps `animation: none` (its opacity is `1` either way).

## Tasks

One commit on `my-649-page-transition-flicker`.

1. `fix:` the test in `packages/ui/src/styles/motion.spec.ts` first: the content group stops its
   animation with `animation-name: none` and no rule of the page block uses the `animation: none`
   shorthand on a group; seen red. Then the CSS change. Docs: nothing is wrong in `ai/rules/css.md`
   or the map; the sentence about the root and the content column stays true.
2. Check by hand: the frame log shows the old snapshot at `0` to the end on three transitions, the
   screencast has no ghost frame; desktop and 390 px, light and dark, keyboard (Tab to a sidebar
   link and Enter), reduced motion has no animation.
