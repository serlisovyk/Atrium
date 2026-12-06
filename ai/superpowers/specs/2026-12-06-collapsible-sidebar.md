# Collapsible sidebar

Spec for MY-472: on desktop the sidebar folds to icons.

## Behavior

- At `48rem` and wider the sidebar has two states: expanded (icon and name) and collapsed (icons
  only). A button at the bottom of the sidebar switches them. Its label is «Згорнути панель» /
  «Розгорнути панель» (`Collapse sidebar` / `Expand sidebar`), with `aria-expanded` and
  `aria-controls` pointing at the sidebar.
- `Ctrl+B` (`⌘B` on macOS) does the same. It does nothing while the focus is in an input, a textarea,
  a select or editable content, and nothing below `48rem`.
- Collapsed, every item shows a tooltip with its name on hover and on keyboard focus, the «soon»
  items too. Links keep their accessible name.
- The state is kept in `localStorage` (`atrium.sidebar`): after a reload the sidebar is as it was. A
  missing or broken value means expanded.
- The width changes with a transition and the content column follows with it; with
  `prefers-reduced-motion` the change is instant.
- Below `48rem` nothing changes: the sidebar is the drawer opened by the header button, always with
  names.
