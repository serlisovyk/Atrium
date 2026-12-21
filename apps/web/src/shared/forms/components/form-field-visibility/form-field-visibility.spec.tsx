import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { z } from 'zod'
import type { FormFieldConfig } from '../../types'
import { Form } from '../form'

interface VisibleValues {
  role: string
  name: string
}

const SCHEMA = z.object({ role: z.string(), name: z.string() })

const FIELDS: readonly FormFieldConfig<VisibleValues>[] = [
  {
    name: 'role',
    type: 'select',
    label: 'auth.fields.email',
    options: [
      { value: 'member', label: 'roles.member' },
      { value: 'guest', label: 'roles.guest' },
    ],
  },
  {
    name: 'name',
    type: 'text',
    label: 'auth.fields.name',
    visibleWhen: { name: 'role', value: 'guest' },
  },
]

function renderForm(onSubmit = vi.fn(() => Promise.resolve())) {
  render(
    <Form
      schema={SCHEMA}
      defaultValues={{ role: 'member', name: '' }}
      fields={FIELDS}
      submitLabel="auth.login.submit"
      onSubmit={onSubmit}
    />,
  )

  return onSubmit
}

describe('visibleWhen', () => {
  test('hides a field while the watched field has another value', () => {
    renderForm()

    expect(screen.queryByLabelText("Ім'я")).not.toBeInTheDocument()
  })

  test('shows the field when the watched field takes the value and hides it again', () => {
    renderForm()

    fireEvent.change(screen.getByLabelText('Електронна пошта'), {
      target: { value: 'guest' },
    })

    expect(screen.getByLabelText("Ім'я")).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Електронна пошта'), {
      target: { value: 'member' },
    })

    expect(screen.queryByLabelText("Ім'я")).not.toBeInTheDocument()
  })

  test('keeps the value of a field that was shown and hidden', async () => {
    const onSubmit = renderForm()
    const select = screen.getByLabelText('Електронна пошта')

    fireEvent.change(select, { target: { value: 'guest' } })
    fireEvent.change(screen.getByLabelText("Ім'я"), { target: { value: 'Ada' } })
    fireEvent.change(select, { target: { value: 'member' } })
    fireEvent.click(screen.getByRole('button', { name: /Увійти/ }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce())

    expect(onSubmit).toHaveBeenCalledWith({ role: 'member', name: 'Ada' })
  })
})
