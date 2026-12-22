# React: forms and UI state

## Forms

- A form is one `<Form>` of `shared/forms`: a zod schema of `@atrium/shared`, `defaultValues`, a
  `fields` array, `submitLabel`, `onSubmit` (usually the action of a mutation hook) and `onSuccess`
  for what follows. There is no hook per form, and a form never calls `useForm` itself.
- The field array is a constant in the feature's `constants/`, typed `FormFieldConfig<Values>`:
  `name` is a key of the schema, `type` is `text`, `email`, `password`, `select`, `combobox` (a list
  of ready values, own text allowed), `date` (`YYYY-MM-DD`, a calendar), `markdown` or `multiselect`
  or `checkboxGrid` (rows are `options`, `columns` the columns, the value a list of `row:column`
  ids), the texts are i18n keys named as `ai/rules/i18n.md` says. `Form` translates them, so a typo
  is a type error. `FormFieldHint` accepts only a hint key (the `Hint` suffix), so a text that takes
  other variables (`{{name}}`) never meets the hint's `values`.
- A field of the array may `normalize` what is typed (the key is upper-cased) and `suggestFrom`
  another field (`toProjectKey` follows the name until the key is typed in by hand):
  `useFormController` does it in the change handler, a feature never watches fields or sets values
  itself. A builder that serves several forms returns `FormFieldBaseConfig` (no `normalize` or
  `suggestFrom`), which fits a form with more values; `autoFocus` marks the field a dialog focuses
  on opening, `describedBy` ties a field to a text outside the form, and every field kind renders
  both. A `select` may take a `hintComponent`: `FormField` renders it through
  `FormFieldWatchedHint`, which alone watches the field and gives the component its `value`, as the
  hint (a field without one watches nothing), so a hint that follows the choice needs no watching in
  a feature.
- A field with `visibleWhen: { name, value }` renders only while the named field holds that value;
  its value stays in the form and the schema still checks it (a `superRefine` makes it required when
  it shows).
- A new field type is a new `case` in `FormField` of `shared/forms` and a value of `FormFieldType`:
  a feature never renders its own inputs inside a form. The input itself stays in `@atrium/ui`: it
  knows no form library, schema or i18n, and `FormField` binds it to the form.
- The field error message is a field error code, never text; `Form` shows it translated (the keys:
  `ai/rules/i18n.md`). A failed submit goes through `parseApiError` (`shared/api`): the field codes
  of `details` land on the fields named in `fields`, any other error is a form-level `role="alert"`
  chosen by the error `code`.
- The submit button is disabled with a `Spinner` while the submit runs and a second submit sends
  nothing; `onSuccess` runs only after `onSubmit` resolved.
- A property edited in place (a task dialog, an inspector) is not a `<Form>`: each field saves on
  its own when it is committed (a select at once, a text on blur or Enter, Escape discards), the
  mutation updates the cache optimistically and rolls back on error, and the value is held while the
  field has focus so a refetch does not overwrite the typing. A text that others may edit too (a
  task title or description) follows the server while untouched and, on an edit conflict, keeps the
  typed text, warns at the field and saves nothing until the person picks a version.
- The hook inside `shared/forms` imports no DOM API, axios or `@atrium/ui`, so the folder can move
  into a package; the axios part is passed in (`parseError`).

## UI state

- Prefer no state: derive values during render.
- Local interactive state stays in the component (`useState`, `useReducer`).
- State of the interface that several distant components share (a collapsed sidebar, an open panel)
  goes into a small Zustand store, one store per concern. A store never holds server data and never
  calls the API. The one other thing a store holds is the access token (`useAuthStore` of
  `shared/session`, read with `getState()` by the axios interceptors); the user stays in TanStack
  Query.
- What a link should restore (the open task, a filter, the active view) belongs in the URL through
  the router (decision `tanstack-router`).
- Who may open a route is decided by its `beforeLoad` through the `QueryClient` of the router
  context, never by a component that watches the session (decision `route-guards-in-the-router`).
- A route path comes from `ROUTES` and an API path from `API_ROUTES` of `@shared/config`, never from
  a string literal. In those classes the paths of one group (one prefix, one area) stand on adjacent
  lines; a blank line only separates groups and a prefix from its paths.
