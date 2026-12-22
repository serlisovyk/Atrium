# Accessibility is checked by a JSX lint and by axe

Date: 2026-12-22 · Status: accepted

## Context

Accessibility rested on attention alone: an icon button without a name passed review and CI.

## Decision

- **The source** is linted by `eslint-plugin-jsx-a11y-x`, its recommended rules, over `apps/web` and
  `packages/ui`. It is the community version: `eslint-plugin-jsx-a11y` declares ESLint 9 at most and
  the repository is on ESLint 10.
- `control-has-associated-label` is on top of the recommended set, which does not report a button
  that holds only an icon. A childless component is not taken for a label (`controlComponents` has
  `*`), so `<Button><Trash2 /></Button>` fails; a component given its `text` is.
- A rule that does not fit a pattern is set in `eslint.config.js`, never by a comment:
  - a container may listen for keys that bubble from its controls (Escape, the send shortcut);
  - a scrollable `region` takes `tabIndex`;
  - options of a listbox have no focus and no keys of their own: the input holds both;
  - a menu and a segmented switch move the focus among their items, the container takes none;
  - the sidebar and the notification panel close on a delegated click of a link;
  - the task description focuses its textarea because the person asked to edit it;
  - the date trigger keeps `aria-invalid`, which its styles and the field rules read.
- **The rendered page** is checked by axe (`@axe-core/playwright`) inside the Playwright scenarios,
  in both colour schemes. Only `serious` and `critical` violations fail.
- An exemption from axe is one rule on one element, with its reason in the helper.

## Consequences

- The lint sees only one file: a name that depends on what a prop or a component renders is left to
  axe, and axe sees only the screens the scenarios open.
- A control whose only content is a component that renders text needs a name or the `text` prop.
- Rejected: axe in jsdom for the component specs, which has no layout and cannot judge contrast or
  what is visible. Failing on every impact: `moderate` and `minor` are mostly advice.
