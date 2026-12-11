# React Rules

The web app is a single-page app behind a login: everything renders in the browser and the data
comes from the API. Why: decisions `vite-react-spa-over-nextjs`, `tanstack-query-for-server-state`
and `own-components-and-css-modules`. Layers: `ai/rules/architecture.md`; code style:
`ai/rules/style.md`; styles: `ai/rules/css.md`.

## Server state

- TanStack Query owns everything that comes from the API. Server data is never copied into
  `useState`, a context or a Zustand store.
- A component never calls `fetch` or axios. The request lives in the feature's service
  (`<name>.service.ts`), a class that extends `BaseService` of `shared/api`: its `get`, `post`, `patch`
  and `delete` take the schema from `@atrium/shared`, throw on a non-2xx status and return the parsed
  answer. A payload that fails its schema is an error, not data. The `Bearer` header and the refresh
  on `401` belong to the axios instance (decision `axios-base-service`), never to a service.
- The feature's `queries/<name>.queries.ts` holds every hook over the service: `use<Name>Query` and
  `use<Name>Mutation`. A hook returns ready values (`{ user, isPending, isError, refetch }`,
  `{ login, isPending }`), never the result of `useQuery` / `useMutation`; a component never calls
  those or reads `data` or `mutateAsync`. The flag keeps TanStack's own name, `isPending`; a field is
  renamed where it is destructured (`const { mutate: revokeInvite, isPending } = ...`), and `return`
  holds shorthand fields only (picking a field out of a response, `invites: data?.invites`, is not a
  rename). A mutation a form awaits returns its action as a function that gives a promise
  (`mutateAsync`); any other returns `mutate` and `isError`, and the call passes `onSuccess` for what
  follows. A `queryOptions` object exists only where the router also loads the query (`readSession`,
  `loadWorkspace`, `redirectToWorkspace`); the hook and the loader share it. A hook that navigates or
  joins another feature stays in `hooks/`.
- Every query key comes from `API_QUERY_KEYS` of `@shared/config`, never a literal: the key of a
  mutation's invalidation or `setQueryData` is the key of its query.
- A mutation names the queries it invalidates or removes in its `meta` (`invalidates`, `removes`:
  keys from `API_QUERY_KEYS`); the client of `createQueryClient` does it, and a mutation that is
  awaited resolves after the refetch. No `useQueryClient` and `onSuccess` for that: `onSuccess` is for
  patching the cache (`setQueryData`). An optimistic update cancels the running queries, saves the previous cache in the
  `onMutate` context, patches it with `setQueryData` and restores it in `onError`; the `meta` refetch
  settles it.
- A query is retried only without an answer or on `5xx`, at most twice, never on `4xx`: a hook sets
  no `retry` of its own. A test client built by `createTestQueryClient` retries nothing.
- A component reads what a route loads through its query (`useWorkspace`), never `useLoaderData`: the
  loader only warms the cache, and only an observed query is refetched when the window regains focus.
- A real-time event only invalidates the queries it touches (`invalidateQueries`, by keys from `API_QUERY_KEYS`); the
  refetch is the one source, there is no second copy of the data and no hand-made patch. A feature subscribes in a
  hook through `useSocketEvents` (a schema per event; an own echo, `originId` equal to `TAB_ID`, is skipped) and
  `useWorkspaceRoom` / `useProjectRoom`; never `socket.on` in a component. A refetch that may answer `404`
  must not be provoked on what the event removed (a deleted project): invalidate its list only.
- A component that reads a query renders every state: pending, error, empty and filled. A failed
  request shows an error state, never a blank screen; a failed load of a list or a section is the
  `LoadError` of `@atrium/ui` with a retry, never a hand-made block.
- A list that loads shows `SkeletonList` with a placeholder row of its own shape (`SKELETON_LIST_ROWS`, or
  `SKELETON_OVERVIEW_ROWS` in an overview block), never a `Spinner`; a `Spinner` stays where the content has no shape.

## Forms

- A form is one `<Form>` of `shared/forms`: a zod schema of `@atrium/shared`, `defaultValues`, a
  `fields` array, `submitLabel`, `onSubmit` (usually the action of a mutation hook) and `onSuccess` for what follows. There is
  no hook per form, and a form never calls `useForm` itself.
- The field array is a constant in the feature's `constants/`, typed `FormFieldConfig<Values>`: `name`
  is a key of the schema, `type` is `text`, `email` or `password`, the texts are i18n keys (`<feature>.fields.<name>`;
  `<feature>.<form>.submit` for the button). `Form` translates them, so a typo is a type error.
  A hint key ends with `Hint` (`auth.register.passwordHint`): `FormFieldHint` accepts only those, so a text
  that takes other variables (`{{name}}`) never meets the hint's `values`.
- A field of the array may `normalize` what is typed (the key is upper-cased) and `suggestFrom` another
  field (`toProjectKey` follows the name until the key is typed in by hand): `useFormController` does it
  in the change handler, a feature never watches fields or sets values itself.
- A new field type is a new `case` in `FormField` of `shared/forms` and a value of `FormFieldType`: a
  feature never renders its own inputs inside a form. The input itself stays in `@atrium/ui`: it
  knows no form library, schema or i18n, and `FormField` binds it to the form.
- The field error message is a field error code, never text; `Form` shows it translated. A failed
  submit goes through `parseApiError` (`shared/api`): the field codes of `details` land on the fields
  named in `fields`, any other error is a form-level `role="alert"` chosen by the error `code` (`errors.form.*`).
- The submit button is disabled with a `Spinner` while the submit runs and a second submit sends
  nothing; `onSuccess` runs only after `onSubmit` resolved.
- The hook inside `shared/forms` imports no DOM API, axios or `@atrium/ui`, so the folder can move into
  a package; the axios part is passed in (`parseError`).

## UI state

- Prefer no state: derive values during render.
- Local interactive state stays in the component (`useState`, `useReducer`).
- State of the interface that several distant components share (a collapsed sidebar, an open panel)
  goes into a small Zustand store, one store per concern. A store never holds server
  data and never calls the API. The one other thing a store holds is the access token
  (`useAuthStore` of `shared/session`, read with `getState()` by the axios interceptors); the user stays in
  TanStack Query.
- What a link should restore (the open task, a filter, the active view) belongs in the URL through
  the router (decision `tanstack-router`).
- Who may open a route is decided by its `beforeLoad` through the `QueryClient` of the router context,
  never by a component that watches the session (decision `route-guards-in-the-router`).
- A route path comes from `ROUTES` and an API path from `API_ROUTES` of `@shared/config`, never from a
  string literal. In those classes the paths of one group (one prefix, one area) stand on adjacent
  lines; a blank line only separates groups and a prefix from its paths.

## Components

- **`&&` for conditional JSX:** `{description && <p>...</p>}`, not `? ... : null`; a number is compared
  explicitly (`count > 0 &&`).
- Function components, one per file, exported by name. A piece that renders markup is a component of
  its own, in its own file, even when one component is its only user.
- A component file holds only its imports and the component: constants, pure helpers and hooks live
  in files of their own.
- **Where constants and hooks live.** What several components of a feature or of the layout share goes
  in the `constants/` and `hooks/` of that level (`app/layout/hooks/use-sidebar/`), not in the folder
  of one of them. A component keeps its own `constants/` and `hooks/` only when it is separate from
  the rest or large, and only what it alone needs.
- A page of `src/pages/` only composes the components of features: no queries of its own, no logic.
- Shared building blocks (buttons, fields, dialogs) are our own components; no UI kit. Navigation that
  looks like a button is `ButtonLink` (`shared/components`), not a `Link` with copied button styles.
- Props are plain data and callbacks named `on<Action>` (`onChange`, `onClose`).
- Up to three props are destructured in the signature. A component with four or more takes `props`
  and destructures it in the first statement of its body, followed by a blank line.
- List keys are stable ids, never an array index.
- The React Compiler memoizes: no manual `useMemo`, `useCallback` or `memo`.
- An overlay is a native `<dialog>` or the Popover API; a positioning library only places it.
  A dialog opens on the first control of its body (the dialog itself if none); `data-autofocus`
  marks another.
- Every visible string goes through the i18n `t` (`react-i18next`, setup in `src/shared/i18n/`),
  with a key in both locales; a component holds no literal copy. One action has one name wherever
  it shows.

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
- A hook is tested through `renderHook` or the component that uses it (`ai/rules/testing.md`).
- Each kind of hook call is its own paragraph: context, refs and ids, router hooks, queries and
  mutations, the `useState` block. Values derived from a hook's result form the next paragraph.

## Accessibility in components

- Real elements: `<button>` for actions, a link for navigation, `<form>`, `<label>`, `<input>`. A
  `div` with `onClick` is a bug.
- Every field has a visible `<label>` tied by `htmlFor` / `id`; every other control has an accessible
  name from its text or an `aria-label`. A placeholder is only an example of the input, never the
  label.
- A field with an error is marked `aria-invalid` and linked to its message through
  `aria-describedby`; an inline form error is announced (`role="alert"`).
- A disclosure control exposes `aria-expanded` and `aria-controls`. A modal is opened with
  `showModal()`: Escape, the inert page and the focus in and back come from the browser.
- Everything a pointer can do works from the keyboard too.
- Images have meaningful `alt` text, or an empty one when decorative.
- One `h1` per screen, no skipped levels.
- The title of the tab is the route's `head` over `getPageHead` (`most specific · context · Atrium`), never
  `document.title` in a component; a new route adds a `titles.*` key in both locales, and its context comes
  from the query cache the loader warmed (`getWorkspaceName`, `getTaskTitle`).
