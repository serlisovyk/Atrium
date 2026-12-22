# Config-driven Form Plan

**Goal:** a form is described by a zod schema and an array of field configs, and one `Form`
component of `shared/forms` renders it. The per-form hooks (`useLoginForm`, `useRegisterForm`) go;
login and register become one `<Form>` each.

**Spec:** none: what the screens show and do stays the same, the login and register tests pin it.
Branch `my-445-config-form`, issue MY-445.

## Design

- **`Form`** (`shared/forms/form/`) takes `schema`, `defaultValues`, `fields`, `submitLabel`,
  `onSubmit(values) => Promise<unknown>` (usually `mutateAsync`), optional `onSuccess(values)`.
  Generic over the values of the schema; no hook is exported to consumers. No `children`, no layout
  and no conditional fields: nothing needs them yet.
- **Field config** (`FormFieldConfig<Values>`, in `types/`): `name` is a `Path<Values>`, so a typo
  is a type error; `type` is `'text' | 'email' | 'password'`; `label` and `placeholder` are i18n
  keys under `<feature>.fields.*` and `submitLabel` one under `<feature>.<form>.submit`, typed as
  the matching template-literal subset of `ParseKeys` (a missing key fails the typecheck; the whole
  `ParseKeys` union does not compile with `t()` because some keys need interpolation);
  `autoComplete`. Field arrays are plain constants in the feature's `constants/`.
- **`hint` is in the config** although the brief lists no hint: the register password field shows
  "at least {{min}} characters". It is `{ key, values: { min } }`: the one interpolation parameter
  the hints have so far, typed so `t` accepts it.
- **`FormField`** renders one field by `type`: a `switch` in which `password` gives `PasswordField`
  and the default gives `TextField` with the `type`. A new type joins as a new `case`. `Form`
  supplies the show and hide texts, so a feature never repeats them.
- **Submit texts are keys too:** `submitLabel` is an i18n key, so `Form` translates everything it
  shows and the pending label (`forms.pending`) lives with it.
- **The hook** (`useFormController`, in `shared/forms/hooks/`, not exported from the area index):
  `useForm` with `zodResolver(schema, ZOD_RESOLVER_OPTIONS)`, the submit flow, the form-level error
  and `getFieldError(name)`. It imports no DOM API, axios or `@atrium/ui`, so the folder could move
  to a package. Flow: a repeat submit while one runs returns early (a ref, so even two events in one
  tick send once); the form error is cleared; `onSubmit` is awaited; on an error the server field
  codes are set on the fields by their `name`s (`applyFieldErrors`, `SERVER_ERROR_TYPE`), and if
  none was set the form error is the kind of the error `code`; `onSuccess` runs only after
  `onSubmit` resolved. The pending state is `formState.isSubmitting`, which also covers the
  validation. Focus on the first invalid field stays React Hook Form's own, through the ref of
  `register`.
- **axios stays out of the hook:** it takes `parseError(error) => { code, fieldErrors }`; `Form`
  passes `parseApiError` of `shared/api`. `ParsedFormError` (the same shape) lives in the area's
  `types/`.
- **Moved from `features/auth` to `shared/forms`:** `FormError`, `SubmitButton`, the styles of
  `AuthForm` (they become the styles of `Form`) and `toFormErrorKind` with its test. `AuthForm`
  becomes `Form`; `resolveFormError` goes, its logic being the hook's. `FORM_ERROR_KIND` and
  `FormErrorKind` move with them.
- **What looked auth-specific stays shared:** `INVALID_CREDENTIALS` is a code of the API contract
  (`ERROR_CODE`), and decision `errors-translated-by-code` translates by code. The three form-level
  texts move from `auth.formError.*` to `errors.form.*`, next to `errors.field.*`, with the same
  words, so the login form shows the same messages. `auth.pending` becomes `forms.pending` and
  `auth.fields.showPassword` and `hidePassword` become `forms.showPassword` and `hidePassword`. A
  second form that needs a code of its own texts adds a code there.
- **Public API of the area:** `Form` and the type `FormFieldConfig`. `ZOD_RESOLVER_OPTIONS`,
  `useTranslateFieldError` and `applyFieldErrors` are used only inside the area after the move, so
  they leave the index (`ai/rules/style.md`, barrels).
- **Login and register:** `LoginForm` and `RegisterForm` each render `<Form>` with the schema of
  `@atrium/shared`, `LOGIN_FIELDS` / `REGISTER_FIELDS` as config arrays, `onSubmit` from the
  mutation, and `onSuccess` navigating as today (login: `resolveRedirect(redirect)`, replace;
  register: `ROUTES.HOME`, replace). `*_DEFAULT_VALUES` stay. `useLoginForm` and `useRegisterForm`
  are deleted.

## Tests first

`Form` (`form.spec.tsx`, `@testing-library/react`, no router): fields rendered from the array
(types, labels, placeholder, autocomplete, hint, the show button of a password); a client validation
error translated in both languages; a server field error on its field and no alert; a form error for
a rate limit, bad credentials and an unknown error; `onSuccess` after success and never after an
error; a double submit sends once and the button is disabled with a spinner; the form error clears
on the next submit. `toFormErrorKind` keeps its test. The login and register tests stay as they are:
they are the behavior pin of the migration.

## Steps

1. Plan (this commit).
2. `Form`, `FormField`, the hook, `FormError`, `SubmitButton`, `toFormErrorKind` and the new locale
   keys in `shared/forms`, each with its test, written first.
3. Login and register on `Form`; `AuthForm`, the auth `FormError` and `SubmitButton`, the two form
   hooks, `resolveFormError`, the old `toFormErrorKind` and the old locale keys removed.
4. Docs: a decision record, the Forms rule in `ai/rules/react.md`, `ai/map.md` (kept under 12 KB),
   the plans index.

## Verification

The `AGENTS.md` checks. The browser check of `/login` and `/register` is the controller's.
