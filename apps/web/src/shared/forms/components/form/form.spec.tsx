import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { AxiosError, AxiosHeaders } from 'axios'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { z } from 'zod'
import { loginRequestSchema, type LoginRequest } from '@atrium/shared'
import { i18n } from '@shared/i18n'
import { fillField } from '@shared/testing/fill-field'
import { pickDate } from '@shared/testing/pick-date'
import type { FormFieldConfig } from '../../types'
import { Form } from './form'

const EMAIL_LABEL = 'Електронна пошта'

const PASSWORD_LABEL = 'Пароль'

const SUBMIT_NAME = /Увійти/

const GENERAL_ERROR_TEXT = 'Щось пішло не так. Спробуйте ще раз'

const PASSWORD_MIN = 8

const FIELDS: readonly FormFieldConfig<LoginRequest>[] = [
  {
    name: 'email',
    type: 'email',
    label: 'auth.fields.email',
    placeholder: 'auth.fields.name',
    autoComplete: 'email',
  },
  {
    name: 'password',
    type: 'password',
    label: 'auth.fields.password',
    hint: { key: 'auth.register.passwordHint', values: { min: PASSWORD_MIN } },
    autoComplete: 'current-password',
  },
]

const DEFAULT_VALUES: LoginRequest = { email: '', password: '' }

interface FormOverrides {
  onSubmit?: (values: LoginRequest) => Promise<unknown>
  onSuccess?: (values: LoginRequest) => void
}

function apiError(status: number, code: string, details?: unknown) {
  return new AxiosError(
    'Request failed',
    AxiosError.ERR_BAD_RESPONSE,
    undefined,
    undefined,
    {
      status,
      statusText: '',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: { error: { code, message: 'An English message', details } },
    },
  )
}

function renderForm(overrides: FormOverrides = {}) {
  const { onSubmit = () => Promise.resolve(), onSuccess = () => undefined } =
    overrides

  return render(
    <Form
      schema={loginRequestSchema}
      defaultValues={DEFAULT_VALUES}
      fields={FIELDS}
      submitLabel="auth.login.submit"
      onSubmit={onSubmit}
      onSuccess={onSuccess}
    />,
  )
}

function fillCredentials() {
  fillField(EMAIL_LABEL, 'ada@example.com')
  fillField(PASSWORD_LABEL, 'correct horse')
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: SUBMIT_NAME }))
}

describe('Form', () => {
  test('renders the fields of the array with their types, labels and texts', () => {
    renderForm()

    const email = screen.getByLabelText(EMAIL_LABEL)
    const password = screen.getByLabelText(PASSWORD_LABEL)

    expect(email).toHaveAttribute('type', 'email')
    expect(email).toHaveAttribute('autocomplete', 'email')
    expect(email).toHaveAttribute('placeholder', "Ім'я")
    expect(password).toHaveAttribute('type', 'password')
    expect(password).toHaveAttribute('autocomplete', 'current-password')
    expect(password).toHaveAccessibleDescription('Щонайменше 8 символів')
    expect(screen.getByRole('button', { name: 'Показати' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: SUBMIT_NAME })).toBeEnabled()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('renders its texts in the current language', async () => {
    await i18n.changeLanguage('en')
    renderForm()

    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Log in/ })).toBeInTheDocument()
  })

  test('shows the validation errors at the fields, translated, and sends nothing', async () => {
    const onSubmit = vi.fn(() => Promise.resolve())

    renderForm({ onSubmit })

    submit()

    const email = screen.getByLabelText(EMAIL_LABEL)

    await waitFor(() => expect(email).toHaveFocus())

    expect(email).toBeInvalid()
    expect(email).toHaveAccessibleDescription("Обов'язкове поле")
    expect(screen.getByLabelText(PASSWORD_LABEL)).toBeInvalid()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  test('translates the validation errors into the current language', async () => {
    await i18n.changeLanguage('en')
    renderForm()

    fillField('Email', 'ada')
    fireEvent.click(screen.getByRole('button', { name: /Log in/ }))

    expect(await screen.findByText('Enter a valid email address')).toBeVisible()
    expect(screen.getByText('This field is required')).toBeVisible()
  })

  test('sends the parsed values of the schema', async () => {
    const onSubmit = vi.fn(() => Promise.resolve())

    renderForm({ onSubmit })

    fillField(EMAIL_LABEL, '  Ada@Example.COM ')
    fillField(PASSWORD_LABEL, 'correct horse')
    submit()

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))

    expect(onSubmit).toHaveBeenCalledWith({
      email: 'ada@example.com',
      password: 'correct horse',
    })
  })

  test('puts a server field error on its field and shows no alert for it', async () => {
    renderForm({
      onSubmit: () => {
        return Promise.reject(apiError(409, 'CONFLICT', { email: 'EMAIL_TAKEN' }))
      },
    })

    fillCredentials()
    submit()

    const email = screen.getByLabelText(EMAIL_LABEL)

    await waitFor(() => expect(email).toBeInvalid())

    expect(email).toHaveAccessibleDescription('Ця пошта вже зареєстрована')
    expect(screen.getByLabelText(PASSWORD_LABEL)).toBeValid()
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(screen.queryByText(GENERAL_ERROR_TEXT)).toBeNull()
  })

  test.each([
    [
      'bad credentials',
      apiError(401, 'INVALID_CREDENTIALS'),
      'Невірна пошта або пароль',
    ],
    [
      'the rate limit',
      apiError(429, 'TOO_MANY_REQUESTS'),
      'Забагато спроб. Спробуйте пізніше',
    ],
    [
      'a write into an archived project',
      apiError(409, 'PROJECT_ARCHIVED'),
      'Проєкт в архіві: відновіть його, щоб змінити',
    ],
    [
      'a person who is not a guest',
      apiError(422, 'NOT_A_GUEST'),
      'Цей учасник більше не гість',
    ],
    [
      'a task over the link limit',
      apiError(409, 'TASK_LINKS_LIMIT'),
      'У задачі вже максимум зв’язків',
    ],
    [
      'a project over the label limit',
      apiError(409, 'LABELS_LIMIT'),
      'У проєкті вже максимум міток',
    ],
    [
      'a project over the status limit',
      apiError(409, 'STATUSES_LIMIT'),
      'У проєкті вже максимум статусів',
    ],
    [
      'a project over the sprint limit',
      apiError(409, 'SPRINTS_LIMIT'),
      'У проєкті вже максимум спринтів',
    ],
    [
      'a project over the template limit',
      apiError(409, 'TASK_TEMPLATES_LIMIT'),
      'У проєкті вже максимум шаблонів задач',
    ],
    [
      'a project over the guest limit',
      apiError(409, 'PROJECT_GUESTS_LIMIT'),
      'У проєкті вже максимум гостей',
    ],
    [
      'a workspace over the project limit',
      apiError(409, 'PROJECTS_LIMIT'),
      'У просторі вже максимум проєктів',
    ],
    [
      'a workspace over the member limit',
      apiError(409, 'WORKSPACE_MEMBERS_LIMIT'),
      'У просторі вже максимум учасників',
    ],
    ['a server error', apiError(500, 'INTERNAL'), GENERAL_ERROR_TEXT],
    ['a network failure', new TypeError('Failed to fetch'), GENERAL_ERROR_TEXT],
  ])('announces %s as a form error', async (_name, error, text) => {
    renderForm({ onSubmit: () => Promise.reject(error) })

    fillCredentials()
    submit()

    expect(await screen.findByRole('alert')).toHaveTextContent(text)
    expect(screen.getByLabelText(EMAIL_LABEL)).toBeValid()
  })

  test('clears the form error when the next submit starts', async () => {
    let answer: () => Promise<void> = () =>
      Promise.reject(apiError(401, 'INVALID_CREDENTIALS'))

    renderForm({ onSubmit: () => answer() })

    fillCredentials()
    submit()

    await screen.findByRole('alert')

    answer = () => Promise.resolve()
    submit()

    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
  })

  test('calls onSuccess with the values only after onSubmit resolved', async () => {
    const onSuccess = vi.fn()

    let resolveSubmit: () => void = () => undefined

    renderForm({
      onSubmit: () => {
        return new Promise<void>((resolve) => {
          resolveSubmit = resolve
        })
      },
      onSuccess,
    })

    fillCredentials()
    submit()

    await waitFor(() => {
      expect(screen.getByRole('button', { name: SUBMIT_NAME })).toBeDisabled()
    })

    expect(onSuccess).not.toHaveBeenCalled()

    resolveSubmit()

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))

    expect(onSuccess).toHaveBeenCalledWith({
      email: 'ada@example.com',
      password: 'correct horse',
    })
  })

  test('does not call onSuccess after an error', async () => {
    const onSuccess = vi.fn()

    renderForm({
      onSubmit: () => Promise.reject(apiError(500, 'INTERNAL')),
      onSuccess,
    })

    fillCredentials()
    submit()

    await screen.findByRole('alert')

    expect(onSuccess).not.toHaveBeenCalled()
  })

  test('disables the button, shows a spinner and sends once for a double submit', async () => {
    const onSubmit = vi.fn(() => new Promise<void>(() => undefined))

    renderForm({ onSubmit })

    fillCredentials()
    submit()

    const button = await screen.findByRole('button', { name: SUBMIT_NAME })

    await waitFor(() => expect(button).toBeDisabled())

    expect(screen.getByRole('status', { name: 'Зачекайте' })).toBeInTheDocument()

    fireEvent.click(button)
    fireEvent.submit(button)

    await act(() => Promise.resolve())

    expect(onSubmit).toHaveBeenCalledTimes(1)
  })
})

describe('Form select field', () => {
  const ROLE_SCHEMA = z.object({ role: z.enum(['member', 'guest']) })

  type RoleValues = z.infer<typeof ROLE_SCHEMA>

  const ROLE_FIELDS: readonly FormFieldConfig<RoleValues>[] = [
    {
      name: 'role',
      type: 'select',
      label: 'invites.fields.role',
      options: [
        { value: 'member', label: 'roles.member' },
        { value: 'guest', label: 'roles.guest' },
      ],
    },
  ]

  function renderRoleForm(onSubmit: (values: RoleValues) => Promise<unknown>) {
    return render(
      <Form
        schema={ROLE_SCHEMA}
        defaultValues={{ role: 'member' }}
        fields={ROLE_FIELDS}
        submitLabel="auth.login.submit"
        onSubmit={onSubmit}
      />,
    )
  }

  test('renders a labelled select with the translated options and the default', () => {
    renderRoleForm(() => Promise.resolve())

    const select = screen.getByRole('combobox', { name: 'Роль' })

    expect(select).toHaveValue('member')
    expect(
      screen.getAllByRole('option').map(({ textContent }) => textContent),
    ).toEqual(['Учасник', 'Гість'])
  })

  test('sends the chosen option', async () => {
    const onSubmit = vi.fn(() => Promise.resolve())

    renderRoleForm(onSubmit)

    fireEvent.change(screen.getByRole('combobox', { name: 'Роль' }), {
      target: { value: 'guest' },
    })
    submit()

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ role: 'guest' }))
  })
})

describe('Form select field with literal options', () => {
  const PERSON_SCHEMA = z.object({ person: z.string() })

  type PersonValues = z.infer<typeof PERSON_SCHEMA>

  const PERSON_FIELDS: readonly FormFieldConfig<PersonValues>[] = [
    {
      name: 'person',
      type: 'select',
      label: 'tasks.fields.assignee',
      options: [
        { value: '', label: 'tasks.options.unassigned' },
        { value: 'ada', text: 'Ada' },
      ],
    },
  ]

  test('shows the text of an option as it is next to a translated one', () => {
    render(
      <Form
        schema={PERSON_SCHEMA}
        defaultValues={{ person: '' }}
        fields={PERSON_FIELDS}
        submitLabel="auth.login.submit"
        onSubmit={() => Promise.resolve()}
      />,
    )

    expect(
      screen.getAllByRole('option').map(({ textContent }) => textContent),
    ).toEqual(['Не призначено', 'Ada'])
  })
})

describe('Form date field', () => {
  const DATE_SCHEMA = z.object({ dueDate: z.string() })

  type DateValues = z.infer<typeof DATE_SCHEMA>

  const DATE_FIELDS: readonly FormFieldConfig<DateValues>[] = [
    { name: 'dueDate', type: 'date', label: 'tasks.fields.dueDate' },
  ]

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 12, 23, 30))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  test('renders a calendar field and sends the picked day as YYYY-MM-DD', async () => {
    const onSubmit = vi.fn(() => Promise.resolve())

    render(
      <Form
        schema={DATE_SCHEMA}
        defaultValues={{ dueDate: '' }}
        fields={DATE_FIELDS}
        submitLabel="auth.login.submit"
        onSubmit={onSubmit}
      />,
    )

    pickDate('Дедлайн', 'Завтра')
    submit()

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ dueDate: '2026-12-13' }),
    )
  })

  test('shows the saved day and clears it', async () => {
    const onSubmit = vi.fn(() => Promise.resolve())

    render(
      <Form
        schema={DATE_SCHEMA}
        defaultValues={{ dueDate: '2026-12-31' }}
        fields={DATE_FIELDS}
        submitLabel="auth.login.submit"
        onSubmit={onSubmit}
      />,
    )

    expect(screen.getByRole('combobox', { name: 'Дедлайн' })).toHaveTextContent('31')

    fireEvent.click(screen.getByRole('combobox', { name: 'Дедлайн' }))
    fireEvent.click(screen.getByRole('button', { name: 'Очистити' }))
    submit()

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ dueDate: '' }))
  })
})

describe('Form combobox field', () => {
  const COMBOBOX_SCHEMA = z.object({ estimate: z.string() })

  type ComboboxValues = z.infer<typeof COMBOBOX_SCHEMA>

  const COMBOBOX_FIELDS: readonly FormFieldConfig<ComboboxValues>[] = [
    {
      name: 'estimate',
      type: 'combobox',
      label: 'tasks.fields.estimate',
      options: [
        { value: '60', text: '1г' },
        { value: '120', text: '2г' },
      ],
    },
  ]

  function renderCombobox(onSubmit: () => Promise<unknown>) {
    render(
      <Form
        schema={COMBOBOX_SCHEMA}
        defaultValues={{ estimate: '' }}
        fields={COMBOBOX_FIELDS}
        submitLabel="auth.login.submit"
        onSubmit={onSubmit}
      />,
    )
  }

  test('offers the options on focus and sends the chosen text', async () => {
    const onSubmit = vi.fn(() => Promise.resolve())

    renderCombobox(onSubmit)

    fireEvent.focus(screen.getByRole('combobox', { name: 'Оцінка' }))

    expect(
      screen
        .getAllByRole('option', { hidden: true })
        .map(({ textContent }) => textContent),
    ).toEqual(['1г', '2г'])

    fireEvent.click(screen.getByRole('option', { name: '2г', hidden: true }))
    submit()

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ estimate: '2г' }))
  })

  test('sends own text as it was typed', async () => {
    const onSubmit = vi.fn(() => Promise.resolve())

    renderCombobox(onSubmit)

    fireEvent.change(screen.getByRole('combobox', { name: 'Оцінка' }), {
      target: { value: '1г 45хв' },
    })
    submit()

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ estimate: '1г 45хв' }),
    )
  })
})

describe('Form linked fields', () => {
  const LINKED_SCHEMA = z.object({ name: z.string(), email: z.string() })

  type LinkedValues = z.infer<typeof LINKED_SCHEMA>

  const NAME_LABEL = "Ім'я"

  const LINKED_FIELDS: readonly FormFieldConfig<LinkedValues>[] = [
    { name: 'name', type: 'text', label: 'auth.fields.name' },
    {
      name: 'email',
      type: 'text',
      label: 'auth.fields.email',
      normalize: (value) => value.toUpperCase(),
      suggestFrom: { name: 'name', derive: (value) => value.slice(0, 3) },
    },
  ]

  function renderLinkedForm(
    onSubmit: (values: LinkedValues) => Promise<unknown> = () => Promise.resolve(),
  ) {
    return render(
      <Form
        schema={LINKED_SCHEMA}
        defaultValues={{ name: '', email: '' }}
        fields={LINKED_FIELDS}
        submitLabel="auth.login.submit"
        onSubmit={onSubmit}
      />,
    )
  }

  test('normalizes a field as it is typed', () => {
    renderLinkedForm()

    fillField(EMAIL_LABEL, 'ada')

    expect(screen.getByLabelText(EMAIL_LABEL)).toHaveValue('ADA')
  })

  test('sends the normalized value', async () => {
    const onSubmit = vi.fn(() => Promise.resolve())

    renderLinkedForm(onSubmit)

    fillField(EMAIL_LABEL, 'ada')
    submit()

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ name: '', email: 'ADA' }),
    )
  })

  test('suggests a value from another field until the field is typed in', () => {
    renderLinkedForm()

    fillField(NAME_LABEL, 'Lovelace')

    expect(screen.getByLabelText(EMAIL_LABEL)).toHaveValue('Lov')

    fillField(NAME_LABEL, 'Babbage')

    expect(screen.getByLabelText(EMAIL_LABEL)).toHaveValue('Bab')

    fillField(EMAIL_LABEL, 'own')
    fillField(NAME_LABEL, 'Turing')

    expect(screen.getByLabelText(EMAIL_LABEL)).toHaveValue('OWN')
  })

  test('follows the other field again once the typed value is cleared', () => {
    renderLinkedForm()

    fillField(EMAIL_LABEL, 'own')
    fillField(EMAIL_LABEL, '')
    fillField(NAME_LABEL, 'Turing')

    expect(screen.getByLabelText(EMAIL_LABEL)).toHaveValue('Tur')
  })

  test('sends the suggested value', async () => {
    const onSubmit = vi.fn(() => Promise.resolve())

    renderLinkedForm(onSubmit)

    fillField(NAME_LABEL, 'Lovelace')
    submit()

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ name: 'Lovelace', email: 'Lov' }),
    )
  })
})

interface NoteValues {
  title: string
  description: string
}

const NOTE_SCHEMA = z.object({ title: z.string(), description: z.string() })

const MARKDOWN_FIELD: FormFieldConfig<NoteValues> = {
  name: 'description',
  type: 'markdown',
  label: 'tasks.fields.description',
}

const DISABLED_TITLE_FIELD: FormFieldConfig<NoteValues> = {
  name: 'title',
  type: 'text',
  label: 'tasks.fields.title',
  isDisabled: true,
}

const NOTE_FIELDS: readonly FormFieldConfig<NoteValues>[] = [
  { name: 'title', type: 'text', label: 'tasks.fields.title' },
  MARKDOWN_FIELD,
]

function renderNote(fields = NOTE_FIELDS) {
  const onSubmit = vi.fn(() => Promise.resolve())

  render(
    <Form
      schema={NOTE_SCHEMA}
      defaultValues={{ title: 'Draw', description: '**bold**' }}
      fields={fields}
      submitLabel="tasks.create.submit"
      onSubmit={onSubmit}
    />,
  )

  return onSubmit
}

describe('Form markdown and disabled fields', () => {
  test('shows a markdown field as a text area and previews what was typed', () => {
    renderNote()

    const textarea = screen.getByLabelText('Опис', { selector: 'textarea' })

    expect(textarea).toHaveValue('**bold**')

    fillField('Опис', 'Some <b>raw</b> text')
    fireEvent.click(screen.getByRole('radio', { name: 'Перегляд' }))

    expect(textarea).not.toBeVisible()
    expect(screen.getByText('Some <b>raw</b> text')).toBeVisible()

    fireEvent.click(screen.getByRole('radio', { name: 'Редагувати' }))

    expect(textarea).toBeVisible()
  })

  test('sends the text typed in the markdown field', async () => {
    const onSubmit = renderNote()

    fillField('Опис', '# Plan')
    fireEvent.click(screen.getByRole('radio', { name: 'Перегляд' }))
    fireEvent.click(screen.getByRole('button', { name: 'Створити' }))

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        title: 'Draw',
        description: '# Plan',
      }),
    )
  })

  test.each([
    ['Ctrl', { ctrlKey: true }],
    ['Cmd', { metaKey: true }],
  ])('sends from the text area on %s + Enter', async (_name, modifier) => {
    const onSubmit = renderNote()

    fillField('Опис', '# Plan')
    fireEvent.keyDown(screen.getByLabelText('Опис', { selector: 'textarea' }), {
      key: 'Enter',
      ...modifier,
    })

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        title: 'Draw',
        description: '# Plan',
      }),
    )
  })

  test('does not send from the text area on a plain Enter', () => {
    const onSubmit = renderNote()

    fireEvent.keyDown(screen.getByLabelText('Опис', { selector: 'textarea' }), {
      key: 'Enter',
    })

    expect(onSubmit).not.toHaveBeenCalled()
  })

  test('disables the fields that are flagged and keeps the rest enabled', () => {
    renderNote([DISABLED_TITLE_FIELD, MARKDOWN_FIELD])

    expect(screen.getByLabelText('Назва')).toBeDisabled()
    expect(screen.getByLabelText('Опис', { selector: 'textarea' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Створити' })).toBeVisible()
  })

  test('sends the values of a disabled field unchanged', async () => {
    const onSubmit = renderNote([DISABLED_TITLE_FIELD, MARKDOWN_FIELD])

    fireEvent.click(screen.getByRole('button', { name: 'Створити' }))

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        title: 'Draw',
        description: '**bold**',
      }),
    )
  })

  test('has no submit button when every field is disabled', () => {
    renderNote(NOTE_FIELDS.map((field) => ({ ...field, isDisabled: true })))

    expect(screen.getByLabelText('Назва')).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Створити' })).toBeNull()
  })

  test('keeps the submit button of a form without fields', () => {
    renderNote([])

    expect(screen.getByRole('button', { name: 'Створити' })).toBeVisible()
  })
})

interface TagValues {
  title: string
  labelIds: string[]
}

const TAG_SCHEMA = z.object({
  title: z.string(),
  labelIds: z.array(z.string()).max(2, { error: 'TOO_LONG' }),
})

const TAG_FIELDS: readonly FormFieldConfig<TagValues>[] = [
  { name: 'title', type: 'text', label: 'tasks.fields.title' },
  {
    name: 'labelIds',
    type: 'multiselect',
    label: 'tasks.fields.labels',
    placeholder: 'tasks.fields.labelsPlaceholder',
    max: 2,
    options: [
      { value: 'bug', text: 'bug', color: 'red' },
      { value: 'design', text: 'design', color: 'purple' },
      { value: 'docs', text: 'docs' },
    ],
  },
]

function renderTags(labelIds: string[] = ['bug']) {
  const onSubmit = vi.fn(() => Promise.resolve())

  render(
    <Form
      schema={TAG_SCHEMA}
      defaultValues={{ title: 'Draw', labelIds }}
      fields={TAG_FIELDS}
      submitLabel="tasks.create.submit"
      onSubmit={onSubmit}
    />,
  )

  return onSubmit
}

describe('Form multiselect fields', () => {
  test('shows the chosen options as chips of a combobox with the label of the field', () => {
    renderTags()

    expect(screen.getByRole('combobox', { name: 'Мітки' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Прибрати bug' })).toBeVisible()
  })

  test('sends the array of the options that were chosen and removed', async () => {
    const onSubmit = renderTags()

    const input = screen.getByRole('combobox', { name: 'Мітки' })

    fireEvent.click(input)
    fireEvent.click(await screen.findByRole('option', { name: /docs/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Прибрати bug' }))
    fireEvent.click(screen.getByRole('button', { name: 'Створити' }))

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        title: 'Draw',
        labelIds: ['docs'],
      }),
    )
  })

  test('stops at the limit of the field', () => {
    renderTags(['bug', 'design'])

    fireEvent.click(screen.getByRole('combobox', { name: 'Мітки' }))

    expect(screen.getByText('Найбільше 2')).toBeVisible()
    expect(screen.getByRole('option', { name: /docs/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  test('shows the error of the field under it and moves the focus to it', async () => {
    renderTags(['bug', 'design', 'docs'])

    fireEvent.click(screen.getByRole('button', { name: 'Створити' }))

    expect(await screen.findByText('Занадто довге значення')).toBeVisible()
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Мітки' })).toHaveFocus(),
    )
  })

  test('disables the input and the chips of a disabled field', () => {
    render(
      <Form
        schema={TAG_SCHEMA}
        defaultValues={{ title: 'Draw', labelIds: ['bug'] }}
        fields={TAG_FIELDS.map((field) => ({ ...field, isDisabled: true }))}
        submitLabel="tasks.create.submit"
        onSubmit={() => Promise.resolve()}
      />,
    )

    expect(screen.getByRole('combobox', { name: 'Мітки' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Прибрати bug' })).toBeNull()
  })
})

interface AttributeValues {
  title: string
  description: string
  priority: string
  labelIds: string[]
}

const ATTRIBUTE_SCHEMA = z.object({
  title: z.string(),
  description: z.string(),
  priority: z.string(),
  labelIds: z.array(z.string()),
})

interface AttributeCase {
  kind: string
  role: 'textbox' | 'combobox'
  name: string
  field: FormFieldConfig<AttributeValues>
}

const ATTRIBUTE_CASES: readonly AttributeCase[] = [
  {
    kind: 'text',
    role: 'textbox',
    name: 'Назва',
    field: { name: 'title', type: 'text', label: 'tasks.fields.title' },
  },
  {
    kind: 'select',
    role: 'combobox',
    name: 'Пріоритет',
    field: {
      name: 'priority',
      type: 'select',
      label: 'tasks.fields.priority',
      options: [{ value: 'none', text: 'none' }],
    },
  },
  {
    kind: 'markdown',
    role: 'textbox',
    name: 'Опис',
    field: {
      name: 'description',
      type: 'markdown',
      label: 'tasks.fields.description',
    },
  },
  {
    kind: 'multiselect',
    role: 'combobox',
    name: 'Мітки',
    field: {
      name: 'labelIds',
      type: 'multiselect',
      label: 'tasks.fields.labels',
      options: [{ value: 'bug', text: 'bug' }],
    },
  },
]

describe.each(ATTRIBUTE_CASES)('Form field attributes of $kind', (attributeCase) => {
  const { role, name, field } = attributeCase

  function renderField(overrides: Partial<FormFieldConfig<AttributeValues>>) {
    render(
      <>
        <p id="note">A note</p>
        <Form
          schema={ATTRIBUTE_SCHEMA}
          defaultValues={{
            title: '',
            description: '',
            priority: 'none',
            labelIds: [],
          }}
          fields={[{ ...field, ...overrides }]}
          submitLabel="tasks.create.submit"
          onSubmit={() => Promise.resolve()}
        />
      </>,
    )

    return screen.getByRole(role, { name })
  }

  test('marks a field that takes the focus of a dialog', () => {
    expect(renderField({ autoFocus: true })).toHaveAttribute('data-autofocus')
  })

  test('marks no field by default', () => {
    expect(renderField({})).not.toHaveAttribute('data-autofocus')
  })

  test('describes a field by the element of the caller', () => {
    expect(renderField({ describedBy: 'note' })).toHaveAccessibleDescription(
      'A note',
    )
  })
})

describe('Form chip and title fields', () => {
  const CHIP_SCHEMA = z.object({
    title: z.string().min(1),
    priority: z.string(),
    assigneeId: z.string(),
    dueDate: z.string(),
    labelIds: z.array(z.string()).max(1),
  })

  type ChipValues = z.infer<typeof CHIP_SCHEMA>

  const CHIP_FIELDS: readonly FormFieldConfig<ChipValues>[] = [
    { name: 'title', type: 'text', label: 'tasks.fields.title', variant: 'title' },
    {
      name: 'priority',
      type: 'select',
      label: 'tasks.fields.priority',
      variant: 'chip',
      options: [
        { value: 'none', label: 'tasks.options.priority.none' },
        { value: 'high', label: 'tasks.options.priority.high' },
      ],
    },
    {
      name: 'assigneeId',
      type: 'select',
      label: 'tasks.fields.assignee',
      variant: 'chip',
      options: [
        { value: '', label: 'tasks.options.unassigned' },
        { value: 'ada', text: 'Ada' },
      ],
    },
    {
      name: 'dueDate',
      type: 'date',
      label: 'tasks.fields.dueDate',
      variant: 'chip',
    },
    {
      name: 'labelIds',
      type: 'multiselect',
      label: 'tasks.fields.labels',
      variant: 'chip',
      max: 1,
      options: [
        { value: 'bug', text: 'bug' },
        { value: 'docs', text: 'docs' },
      ],
    },
  ]

  function submitChips() {
    fireEvent.click(screen.getByRole('button', { name: 'Створити' }))
  }

  function renderChips(
    onSubmit: (values: ChipValues) => Promise<unknown> = () => Promise.resolve(),
    values: Partial<ChipValues> = {},
  ) {
    return render(
      <Form
        schema={CHIP_SCHEMA}
        defaultValues={{
          title: 'Plan',
          priority: 'none',
          assigneeId: '',
          dueDate: '',
          labelIds: [],
          ...values,
        }}
        fields={CHIP_FIELDS}
        submitLabel="tasks.create.submit"
        onSubmit={onSubmit}
      />,
    )
  }

  test('shows each chip with its value, or its name when it has none', () => {
    renderChips(undefined, {
      assigneeId: 'ada',
      dueDate: '2026-12-31',
      labelIds: ['bug'],
    })

    expect(
      screen.getByRole('button', { name: 'Пріоритет: Без пріоритету' }),
    ).toBeVisible()
    expect(screen.getByRole('button', { name: 'Виконавець: Ada' })).toBeVisible()
    expect(screen.getByRole('button', { name: /^Дедлайн: .*2026/ })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Мітки: bug' })).toBeVisible()
  })

  test('shows the name of a property that has no value', () => {
    renderChips()

    expect(screen.getByRole('button', { name: 'Виконавець' })).toHaveTextContent(
      'Виконавець',
    )
    expect(screen.getByRole('button', { name: 'Мітки' })).toHaveAttribute(
      'data-empty',
    )
  })

  test('keeps the title as a labelled input and the chips in one group after it', () => {
    renderChips()

    const title = screen.getByLabelText('Назва')
    const chip = screen.getByRole('button', { name: /^Пріоритет/ })

    expect(title.closest('[data-variant]')).toHaveAttribute('data-variant', 'title')
    expect(
      title.compareDocumentPosition(chip) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(chip.parentElement).toBe(
      screen.getByRole('button', { name: 'Виконавець' }).parentElement,
    )
  })

  function openChip(name: RegExp) {
    fireEvent.click(screen.getByRole('button', { name }))

    return within(screen.getByRole('dialog', { name: name.source.slice(1) }))
  }

  test('puts a chosen value on the chip, closes it and sends the value', async () => {
    const onSubmit = vi.fn(() => Promise.resolve())

    renderChips(onSubmit)

    const panel = openChip(/^Пріоритет/)

    fireEvent.change(panel.getByLabelText('Пріоритет'), {
      target: { value: 'high' },
    })

    const chip = await screen.findByRole('button', { name: 'Пріоритет: Високий' })

    expect(chip).toHaveAttribute('aria-expanded', 'false')

    submitChips()

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ priority: 'high' }),
    )
  })

  test('shows the day chosen in the calendar on its chip', async () => {
    const onSubmit = vi.fn(() => Promise.resolve())

    renderChips(onSubmit)

    const panel = openChip(/^Дедлайн/)

    fireEvent.click(panel.getByRole('combobox', { name: 'Дедлайн' }))
    fireEvent.click(screen.getByRole('button', { name: 'Завтра' }))

    expect(
      await screen.findByRole('button', { name: /^Дедлайн: .*2026/ }),
    ).toBeVisible()

    submitChips()

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          dueDate: expect.stringMatching(/^\d{4}-\d\d-\d\d$/),
        }),
      ),
    )
  })

  test('marks the chip of an invalid field and says why under the row', async () => {
    renderChips(undefined, { labelIds: ['bug', 'docs'] })

    submitChips()

    expect(await screen.findByRole('alert')).toHaveTextContent('Мітки')
    expect(screen.getByRole('button', { name: /^Мітки/ })).toHaveAttribute(
      'data-invalid',
      'true',
    )
  })
})

describe('Form change and initial values', () => {
  test('reports every change of a field with all the values', () => {
    const onChange = vi.fn()

    render(
      <Form
        schema={loginRequestSchema}
        defaultValues={DEFAULT_VALUES}
        fields={FIELDS}
        submitLabel="auth.login.submit"
        onSubmit={() => Promise.resolve()}
        onChange={onChange}
      />,
    )

    fillField(EMAIL_LABEL, 'ada@example.com')

    expect(onChange).toHaveBeenLastCalledWith({
      email: 'ada@example.com',
      password: '',
    })
  })

  test('starts from the initial values and resets to the default ones', async () => {
    render(
      <Form
        schema={loginRequestSchema}
        defaultValues={DEFAULT_VALUES}
        initialValues={{ email: 'ada@example.com', password: 'correct horse' }}
        fields={FIELDS}
        submitLabel="auth.login.submit"
        onSubmit={() => Promise.resolve()}
        isResetOnSuccess
      />,
    )

    expect(screen.getByLabelText(EMAIL_LABEL)).toHaveValue('ada@example.com')

    submit()

    await waitFor(() => expect(screen.getByLabelText(EMAIL_LABEL)).toHaveValue(''))
  })

  test('keeps the focus in the field the member sent from after the reset', async () => {
    render(
      <Form
        schema={loginRequestSchema}
        defaultValues={DEFAULT_VALUES}
        fields={FIELDS}
        submitLabel="auth.login.submit"
        onSubmit={() => Promise.resolve()}
        isResetOnSuccess
      />,
    )

    fillField(EMAIL_LABEL, 'ada@example.com')
    fillField(PASSWORD_LABEL, 'correct horse')
    screen.getByLabelText(EMAIL_LABEL).focus()

    submit()

    await waitFor(() => expect(screen.getByLabelText(EMAIL_LABEL)).toHaveValue(''))
    await waitFor(() => expect(screen.getByLabelText(EMAIL_LABEL)).toHaveFocus())
  })

  test('holds the submit until something is typed, when asked to', () => {
    render(
      <Form
        schema={loginRequestSchema}
        defaultValues={DEFAULT_VALUES}
        fields={FIELDS}
        submitLabel="auth.login.submit"
        onSubmit={() => Promise.resolve()}
        isSubmitDisabledUntilDirty
      />,
    )

    const button = screen.getByRole('button', { name: SUBMIT_NAME })

    expect(button).toBeDisabled()

    fillField(PASSWORD_LABEL, 'c')
    expect(button).toBeEnabled()

    fillField(PASSWORD_LABEL, '')
    expect(button).toBeDisabled()
  })
})
