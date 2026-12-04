# Own components and CSS Modules

Date: 2026-12-04 · Status: accepted

## Context

Atrium is the author's main portfolio project, with the hardest and most visible parts on the
frontend, and an umbrella for several modules that must share one base instead of each bringing its
own layout and widgets. Looking like a tutorial clone is an anti-goal.

## Decision

- The interface is built from the project's own components; shared ones will live in `packages/ui`.
- Styles are plain CSS in CSS Modules, one module per component, checked by Stylelint.
- Design tokens are custom properties (colours, spacing, radii, fonts) with a light and a dark
  theme; components use only tokens (`ai/rules/css.md`).

## Consequences

- A button, a field or a dialog is written once and reused by every module.
- Class names are camelCase so that they read as properties in TypeScript.
- Accessibility of the components is the project's own job: keyboard, focus, names and contrast are
  in `ai/rules/definition-of-done.md`.
- Overlays are planned on the native `<dialog>` and the Popover API, with a library only for
  positioning: the working choice of the design spec, confirmed by the plan that builds them.
- Rejected: Tailwind or another utility framework, and a ready UI kit (the components and their
  styles are part of what a frontend portfolio project shows; with a kit they would be someone
  else's).
