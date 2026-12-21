import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import type { CheckboxGridProps } from '../../types'
import { CheckboxGrid } from './checkbox-grid'

const ROWS = [
  { value: 'tasks', label: 'Tasks' },
  { value: 'projects', label: 'Projects' },
]

const COLUMNS = [
  { value: 'read', label: 'Read' },
  { value: 'write', label: 'Write' },
]

function renderGrid(props: Partial<CheckboxGridProps> = {}) {
  const onChange = vi.fn()

  render(
    <CheckboxGrid
      label="Access"
      rows={ROWS}
      columns={COLUMNS}
      value={[]}
      onChange={onChange}
      {...props}
    />,
  )

  return onChange
}

describe('CheckboxGrid', () => {
  test('is a group named by its label', () => {
    renderGrid()

    expect(screen.getByRole('group', { name: 'Access' })).toBeInTheDocument()
  })

  test('shows a checkbox for every row and column, named by both', () => {
    renderGrid()

    expect(screen.getAllByRole('checkbox')).toHaveLength(4)
    expect(screen.getByRole('checkbox', { name: 'Tasks: Read' })).toBeInTheDocument()
    expect(
      screen.getByRole('checkbox', { name: 'Projects: Write' }),
    ).toBeInTheDocument()
  })

  test('heads the columns and the rows', () => {
    renderGrid()

    expect(screen.getByRole('columnheader', { name: 'Write' })).toBeInTheDocument()
    expect(screen.getByRole('rowheader', { name: 'Tasks' })).toBeInTheDocument()
  })

  test('checks the cells of the value, a cell id being row:column', () => {
    renderGrid({ value: ['tasks:write', 'projects:read'] })

    expect(screen.getByRole('checkbox', { name: 'Tasks: Write' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Projects: Read' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Tasks: Read' })).not.toBeChecked()
  })

  test('adds a cell to the value on a click', () => {
    const onChange = renderGrid({ value: ['tasks:read'] })

    fireEvent.click(screen.getByRole('checkbox', { name: 'Projects: Read' }))

    expect(onChange).toHaveBeenCalledExactlyOnceWith(['tasks:read', 'projects:read'])
  })

  test('removes a cell from the value on a click', () => {
    const onChange = renderGrid({ value: ['tasks:read', 'projects:read'] })

    fireEvent.click(screen.getByRole('checkbox', { name: 'Tasks: Read' }))

    expect(onChange).toHaveBeenCalledExactlyOnceWith(['projects:read'])
  })

  test('disables every cell', () => {
    renderGrid({ isDisabled: true })

    for (const checkbox of screen.getAllByRole('checkbox')) {
      expect(checkbox).toBeDisabled()
    }
  })

  test('describes the group by its hint and shows an error as an alert', () => {
    renderGrid({ hint: 'Write includes read', error: 'Pick one' })

    expect(
      screen.getByRole('group', { name: 'Access' }),
    ).toHaveAccessibleDescription('Write includes read Pick one')
    expect(screen.getByRole('alert')).toHaveTextContent('Pick one')
  })

  test('renders the action beside the label', () => {
    renderGrid({ action: <button type="button">Select all</button> })

    expect(screen.getByRole('button', { name: 'Select all' })).toBeInTheDocument()
  })

  test('reports a blur of a cell', () => {
    const onBlur = vi.fn()
    renderGrid({ onBlur })

    const checkbox = screen.getByRole('checkbox', { name: 'Tasks: Read' })
    fireEvent.focus(checkbox)
    fireEvent.blur(checkbox)

    expect(onBlur).toHaveBeenCalledOnce()
  })
})
