import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { z } from 'zod'
import { i18n } from '@shared/i18n'
import type { FormFieldConfig } from '../../types'
import { Form } from '../form'

interface GridValues {
  access: string[]
}

const SCHEMA = z.object({ access: z.array(z.string()).min(1) })

const MEMBER_CELLS = ['owner:member', 'admin:member']

function keepMemberWithGuest(cells: string[]) {
  const missing = MEMBER_CELLS.filter((cell) => {
    return cells.includes(cell.replace('member', 'guest')) && !cells.includes(cell)
  })

  return [...cells, ...missing]
}

const FIELDS: readonly FormFieldConfig<GridValues>[] = [
  {
    name: 'access',
    type: 'checkboxGrid',
    label: 'auth.fields.name',
    options: [
      { value: 'owner', label: 'roles.owner' },
      { value: 'admin', label: 'roles.admin' },
    ],
    columns: [
      { value: 'member', label: 'roles.member' },
      { value: 'guest', label: 'roles.guest' },
    ],
    normalize: (value) =>
      Array.isArray(value) ? keepMemberWithGuest(value) : value,
  },
]

function renderGrid(onSubmit = vi.fn(() => Promise.resolve())) {
  render(
    <Form
      schema={SCHEMA}
      defaultValues={{ access: [] }}
      fields={FIELDS}
      submitLabel="auth.login.submit"
      onSubmit={onSubmit}
    />,
  )

  return onSubmit
}

function getCell(name: string) {
  return screen.getByRole('checkbox', { name })
}

describe('CheckboxGridFormField', () => {
  test('renders the rows and columns of the field as a named group', () => {
    renderGrid()

    expect(screen.getByRole('group', { name: "Ім'я" })).toBeInTheDocument()
    expect(screen.getByRole('rowheader', { name: 'Власник' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Гість' })).toBeInTheDocument()
    expect(screen.getAllByRole('checkbox')).toHaveLength(4)
  })

  test('submits the checked cells as row:column ids', async () => {
    const onSubmit = renderGrid()

    fireEvent.click(getCell('Власник: Учасник'))
    fireEvent.click(screen.getByRole('button', { name: /Увійти/ }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce())

    expect(onSubmit).toHaveBeenCalledWith({ access: ['owner:member'] })
  })

  test('runs the normalize of the field on a change', () => {
    renderGrid()

    fireEvent.click(getCell('Адміністратор: Гість'))

    expect(getCell('Адміністратор: Гість')).toBeChecked()
    expect(getCell('Адміністратор: Учасник')).toBeChecked()
    expect(getCell('Власник: Учасник')).not.toBeChecked()
  })

  test('checks every cell with the select all button and clears them again', () => {
    renderGrid()

    fireEvent.click(screen.getByRole('button', { name: 'Вибрати все' }))

    for (const checkbox of screen.getAllByRole('checkbox')) {
      expect(checkbox).toBeChecked()
    }

    fireEvent.click(screen.getByRole('button', { name: 'Зняти все' }))

    for (const checkbox of screen.getAllByRole('checkbox')) {
      expect(checkbox).not.toBeChecked()
    }
  })

  test('offers the select all button again after one cell is cleared', () => {
    renderGrid()

    fireEvent.click(screen.getByRole('button', { name: 'Вибрати все' }))
    fireEvent.click(getCell('Власник: Гість'))

    expect(screen.getByRole('button', { name: 'Вибрати все' })).toBeInTheDocument()
  })

  test('shows the field error of an empty selection and sends nothing', async () => {
    const onSubmit = renderGrid()

    fireEvent.click(screen.getByRole('button', { name: /Увійти/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Занадто коротке значення',
    )
    expect(onSubmit).not.toHaveBeenCalled()
  })

  test('translates the select all button into the current language', async () => {
    await i18n.changeLanguage('en')
    renderGrid()

    expect(screen.getByRole('button', { name: 'Select all' })).toBeInTheDocument()

    await i18n.changeLanguage('uk')
  })
})
