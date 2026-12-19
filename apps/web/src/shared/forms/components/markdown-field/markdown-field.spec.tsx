import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useState, type PropsWithChildren } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { z } from 'zod'
import {
  MentionDirectoryContext,
  MentionSourceContext,
  type MentionCandidate,
} from '@shared/mentions'
import { fillField } from '@shared/testing/fill-field'
import type { FormFieldConfig } from '../../types'
import { Form } from '../form'

interface NoteValues {
  body: string
}

const OLENA: MentionCandidate = {
  userId: '2a1d0c47-6b0e-4a1f-9d0b-0c8f6a1e0b02',
  name: 'Олена',
  email: 'olena@example.com',
}

const OLEKSANDR: MentionCandidate = {
  userId: '3b2e1d58-7c1f-4b2a-8e1c-1d9a7b2f1c03',
  name: 'Олександр',
  email: 'oleksandr@example.com',
}

const TARAS: MentionCandidate = {
  userId: '4c3f2e69-8d2a-4c3b-9f2d-2eab8c3a2d04',
  name: 'Тарас',
  email: 'taras@example.com',
}

const PEOPLE = [OLENA, OLEKSANDR, TARAS]

const FIELD: FormFieldConfig<NoteValues> = {
  name: 'body',
  type: 'markdown',
  label: 'tasks.fields.comment',
}

const LABEL = 'Коментар'

const queries: (string | null)[] = []

function FakeSource({ children }: PropsWithChildren) {
  const [query, setQuery] = useState<string | null>(null)

  const search = (next: string | null) => {
    queries.push(next)
    setQuery(next)
  }

  const candidates =
    query === null
      ? []
      : PEOPLE.filter(({ name }) =>
          name.toLowerCase().startsWith(query.toLowerCase()),
        )

  return (
    <MentionSourceContext
      value={{ candidates, hasMore: false, loadMore: vi.fn(), search }}
    >
      {children}
    </MentionSourceContext>
  )
}

function renderField(isMentionable = true) {
  queries.length = 0

  const onSubmit = vi.fn(() => Promise.resolve())
  const onKeyDown = vi.fn()

  const form = (
    <div onKeyDown={onKeyDown}>
      <MentionDirectoryContext
        value={{
          names: new Map(PEOPLE.map(({ userId, name }) => [userId, name])),
          currentUserId: null,
        }}
      >
        <Form
          schema={z.object({ body: z.string() })}
          defaultValues={{ body: '' }}
          fields={[FIELD]}
          submitLabel="tasks.create.submit"
          onSubmit={onSubmit}
        />
      </MentionDirectoryContext>
    </div>
  )

  render(isMentionable ? <FakeSource>{form}</FakeSource> : form)

  return { onSubmit, onKeyDown, textarea: screen.getByLabelText(LABEL) }
}

function type(textarea: HTMLElement, value: string) {
  fillField(LABEL, value)

  if (!(textarea instanceof HTMLTextAreaElement)) throw new Error('No text area')

  textarea.setSelectionRange(value.length, value.length)
  fireEvent.select(textarea)
}

describe('MarkdownField mentions', () => {
  test('lists the people matching what follows the at sign', async () => {
    const { textarea } = renderField()

    type(textarea, 'Ask @Ол')

    const list = await screen.findByRole('listbox')
    const options = within(list).getAllByRole('option')

    expect(options.map(({ textContent }) => textContent)).toEqual([
      'Оленаolena@example.com',
      'Олександрoleksandr@example.com',
    ])
    expect(queries.at(-1)).toBe('Ол')
    expect(textarea).toHaveAttribute('aria-controls', list.id)
    expect(textarea).toHaveAttribute('aria-activedescendant', options[0]?.id)
    expect(options[0]).toHaveAttribute('aria-selected', 'true')
  })

  test('puts the mention of the chosen person in the text on Enter', async () => {
    const { textarea } = renderField()

    type(textarea, 'Ask @Ол')
    await screen.findByRole('listbox')

    fireEvent.keyDown(textarea, { key: 'Enter' })

    expect(textarea).toHaveValue(`Ask @[Олена](user:${OLENA.userId}) `)
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(textarea).toHaveProperty(
      'selectionStart',
      `Ask @[Олена](user:${OLENA.userId}) `.length,
    )
  })

  test('sends the mention with the form', async () => {
    const { textarea, onSubmit } = renderField()

    type(textarea, '@Ол')
    await screen.findByRole('listbox')
    fireEvent.keyDown(textarea, { key: 'Enter' })
    fireEvent.click(screen.getByRole('button', { name: 'Створити' }))

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        body: `@[Олена](user:${OLENA.userId}) `,
      }),
    )
  })

  test('moves the choice with the arrows, wrapping, and picks it with Tab', async () => {
    const { textarea } = renderField()

    type(textarea, '@Ол')
    await screen.findByRole('listbox')

    fireEvent.keyDown(textarea, { key: 'ArrowDown' })

    expect(screen.getAllByRole('option')[1]).toHaveAttribute('aria-selected', 'true')

    fireEvent.keyDown(textarea, { key: 'ArrowDown' })

    expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-selected', 'true')

    fireEvent.keyDown(textarea, { key: 'ArrowUp' })
    fireEvent.keyDown(textarea, { key: 'Tab' })

    expect(textarea).toHaveValue(`@[Олександр](user:${OLEKSANDR.userId}) `)
  })

  test('closes on Escape without letting the dialog around it close', async () => {
    const { textarea, onKeyDown } = renderField()

    type(textarea, '@Ол')
    await screen.findByRole('listbox')

    const notPrevented = fireEvent.keyDown(textarea, { key: 'Escape' })

    expect(notPrevented).toBe(false)
    expect(onKeyDown).not.toHaveBeenCalled()
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(textarea).toHaveValue('@Ол')
  })

  test('opens again when the typing goes on after Escape', async () => {
    const { textarea } = renderField()

    type(textarea, '@Ол')
    await screen.findByRole('listbox')
    fireEvent.keyDown(textarea, { key: 'Escape' })
    type(textarea, '@Оле')

    expect(await screen.findByRole('listbox')).toBeVisible()
  })

  test('chooses with a click and keeps the focus in the text', async () => {
    const { textarea } = renderField()

    textarea.focus()
    type(textarea, '@Тар')

    const option = await screen.findByRole('option', { name: /Тарас/ })

    expect(fireEvent.mouseDown(option)).toBe(false)

    fireEvent.click(option)

    expect(textarea).toHaveValue(`@[Тарас](user:${TARAS.userId}) `)
    expect(textarea).toHaveFocus()
  })

  test('lets Enter, the arrows and Escape through while there is no list', () => {
    const { textarea, onKeyDown } = renderField()

    type(textarea, 'Hello')

    for (const key of ['Enter', 'ArrowDown', 'Escape']) {
      expect(fireEvent.keyDown(textarea, { key })).toBe(true)
    }

    expect(onKeyDown).toHaveBeenCalledTimes(3)
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  test('shows no list when nobody matches', () => {
    const { textarea } = renderField()

    type(textarea, '@Яр')

    expect(screen.queryByRole('listbox')).toBeNull()
  })

  test('asks for nobody while there is no trigger', () => {
    const { textarea } = renderField()

    type(textarea, 'plain text')

    expect(queries.at(-1)).toBeNull()
  })

  test('stops asking for people after Escape and after a choice', async () => {
    const { textarea } = renderField()

    type(textarea, '@Ол')
    await screen.findByRole('listbox')

    expect(queries.at(-1)).toBe('Ол')

    fireEvent.keyDown(textarea, { key: 'Escape' })

    expect(queries.at(-1)).toBeNull()

    type(textarea, '@Оле')
    await screen.findByRole('listbox')

    expect(queries.at(-1)).toBe('Оле')

    fireEvent.keyDown(textarea, { key: 'Enter' })

    expect(queries.at(-1)).toBeNull()
  })

  test('is the plain text area where no source is given', () => {
    const { textarea } = renderField(false)

    type(textarea, '@Ол')

    expect(screen.queryByRole('listbox')).toBeNull()
    expect(fireEvent.keyDown(textarea, { key: 'Enter' })).toBe(true)
    expect(textarea).not.toHaveAttribute('aria-controls')
  })

  test('previews a mention as the name of the person', async () => {
    const { textarea } = renderField()

    type(textarea, '@Ол')
    await screen.findByRole('listbox')
    fireEvent.keyDown(textarea, { key: 'Enter' })
    fireEvent.click(screen.getByRole('radio', { name: 'Перегляд' }))

    expect(screen.getByText('@Олена')).toBeVisible()
  })
})

describe('MarkdownField reset', () => {
  function renderResettingForm(onSubmit: () => Promise<unknown>) {
    render(
      <Form
        schema={z.object({ body: z.string() })}
        defaultValues={{ body: '' }}
        fields={[FIELD]}
        submitLabel="tasks.create.submit"
        onSubmit={onSubmit}
        isResetOnSuccess
      />,
    )
  }

  function openPreview() {
    fillField(LABEL, 'Some **text**')
    fireEvent.click(screen.getByRole('radio', { name: 'Перегляд' }))
  }

  test('returns to the edit mode with an empty text area after the form is sent', async () => {
    renderResettingForm(() => Promise.resolve())

    openPreview()

    expect(screen.getByLabelText(LABEL)).not.toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Створити' }))

    await waitFor(() => expect(screen.getByLabelText(LABEL)).toBeVisible())

    expect(screen.getByLabelText(LABEL)).toHaveValue('')
    expect(screen.getByRole('radio', { name: 'Редагувати' })).toBeChecked()
    expect(screen.queryByText('text')).toBeNull()
  })

  test('keeps the preview when the sending fails', async () => {
    const onSubmit = vi.fn(() => Promise.reject(new Error('Failed')))

    renderResettingForm(onSubmit)

    openPreview()

    fireEvent.click(screen.getByRole('button', { name: 'Створити' }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalled())

    expect(screen.getByRole('radio', { name: 'Перегляд' })).toBeChecked()
    expect(screen.getByText('text')).toBeVisible()
  })
})
