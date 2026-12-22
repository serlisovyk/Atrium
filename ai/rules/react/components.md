# React: components, effects, hooks and accessibility

## Components

- **`&&` for conditional JSX:** `{description && <p>...</p>}`, not `? ... : null`; a number is
  compared explicitly (`count > 0 &&`).
- Function components, one per file, exported by name. A piece that renders markup is a component of
  its own, in its own file, even when one component is its only user.
- A component file holds only its imports and the component: constants, pure helpers and hooks live
  in files of their own.
- **Where constants and hooks live.** What several components of a feature or of the layout share
  goes in the `constants/` and `hooks/` of that level (`app/layout/hooks/use-sidebar/`), not in the
  folder of one of them. A component keeps its own `constants/` and `hooks/` only when it is
  separate from the rest or large, and only what it alone needs.
- A page of `src/pages/` only composes the components of features: no queries of its own, no logic.
- Shared building blocks (buttons, fields, dialogs) are our own components; no UI kit. Navigation
  that looks like a button is `ButtonLink` (`shared/components`), not a `Link` with copied button
  styles.
- Props are plain data and callbacks named `on<Action>` (`onChange`, `onClose`).
- Up to three props are destructured in the signature. A component with four or more takes `props`
  and destructures it in the first statement of its body, followed by a blank line.
- List keys are stable ids, never an array index.
- The React Compiler memoizes: no manual `useMemo`, `useCallback` or `memo`.
- An overlay is a native `<dialog>` or the Popover API; a positioning library only places it. A
  dialog opens on the first control of its body (the dialog itself if none); `data-autofocus` marks
  another.
- A new component of `packages/ui` also gets a section in the showcase (`features/ui-showcase`, page
  `/dev/ui`): its variants, states (`disabled`, loading, error, empty) and a long text; a test fails
  for an exported component without one.
- Every visible string goes through the i18n `t`, with a key in both locales: `ai/rules/i18n.md`.

## Effects

- An effect only synchronizes with something outside React (the document, a browser API, a socket)
  and returns its cleanup when it subscribes. A browser value that only feeds the render is read
  with `useSyncExternalStore`, not copied into state by an effect.
- Fetching is never an effect: it is a query.
- Work that follows a user action runs in the event handler, not in an effect that watches state. Do
  not copy props into state with an effect.

## Hooks

- A component with real logic (a form's fields and submit, a drag, a menu's open state) moves it
  into its own hook, `use<Name>` in `use-<name>/use-<name>.ts`, and keeps only the markup.
- **Store selectors are named hooks** next to the store (`useTheme()`, `useSetTheme()`); a component
  never writes `useThemeStore((state) => state.theme)`.
- A hook is tested through `renderHook` or the component that uses it (`ai/rules/testing/`).
- Each kind of hook call is its own paragraph: context, refs and ids, router hooks, queries and
  mutations, the `useState` block. Values derived from a hook's result form the next paragraph.

## Accessibility in components

- Real elements: `<button>` for actions, a link for navigation, `<form>`, `<label>`, `<input>`. A
  `div` with `onClick` is a bug.
- Every field has a visible `<label>` tied by `htmlFor` / `id`; every other control has an
  accessible name from its text or an `aria-label`. A placeholder is only an example of the input,
  never the label.
- The visible text of a control is a part of its accessible name: an `aria-label` that replaces the
  text repeats it (voice control users say what they see).
- The lint (`jsx-a11y-x`) takes text, an expression, `aria-label`, `aria-labelledby` or a `text`
  prop for a name, never a child component alone (an icon). A rule that does not fit a pattern is
  set in `eslint.config.js` by file, never by a comment (decision
  `accessibility-checked-by-lint-and-axe`).
- A field with an error is marked `aria-invalid` and linked to its message through
  `aria-describedby`; an inline form error is announced (`role="alert"`).
- A disclosure control exposes `aria-expanded` and `aria-controls`. A modal is opened with
  `showModal()`: Escape, the inert page and the focus in and back come from the browser.
- Everything a pointer can do works from the keyboard too. A new action with a key in `SHORTCUTS`
  also gets an entry in `COMMAND_DEFINITIONS` (`features/commands`; its texts: `ai/rules/i18n.md`),
  and the command calls the same hook the key calls: one action, one code path.
- Images have meaningful `alt` text, or an empty one when decorative.
- One `h1` per screen, no skipped levels.
- A new page gets the focus on its `h1` (`focusPage`, `preventScroll`: the router owns the scroll),
  not on the first load, a query change or a task dialog; no live region. A layout starts with
  `SkipLink` to `<main id={MAIN_CONTENT_ID}>`.
- The title of the tab is the route's `head` over `getPageHead`
  (`most specific · context · Atrium`), never `document.title` in a component; a new route adds a
  `titles.*` key (`ai/rules/i18n.md`), and its context comes from the query cache the loader warmed
  (`getWorkspaceName`, `getTaskTitle`).
