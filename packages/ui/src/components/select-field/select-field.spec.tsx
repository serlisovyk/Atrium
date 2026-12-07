import { fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { SelectField } from './select-field'

const OPTIONS = [
  { value: 'member', label: 'Member' },
  { value: 'guest', label: 'Guest' },
]

describe('SelectField', () => {
  test('is a combobox found by its label with every option', () => {
    render(<SelectField label="Role" options={OPTIONS} />)

    const select = screen.getByLabelText('Role')

    expect(select).toBeInstanceOf(HTMLSelectElement)
    expect(
      screen.getAllByRole('option').map(({ textContent }) => textContent),
    ).toEqual(['Member', 'Guest'])
  })

  test('reports the chosen value', () => {
    const onChange = vi.fn()

    render(<SelectField label="Role" options={OPTIONS} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText('Role'), { target: { value: 'guest' } })

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(screen.getByLabelText('Role')).toHaveValue('guest')
  })

  test('describes the select by the hint', () => {
    render(<SelectField label="Role" options={OPTIONS} hint="Who they become" />)

    expect(screen.getByLabelText('Role')).toHaveAccessibleDescription(
      'Who they become',
    )
  })

  test('marks the select invalid and announces the error', () => {
    render(<SelectField label="Role" options={OPTIONS} error="Required" />)

    const select = screen.getByLabelText('Role')

    expect(select).toHaveAttribute('aria-invalid', 'true')
    expect(select).toHaveAccessibleDescription('Required')
    expect(screen.getByRole('alert')).toHaveTextContent('Required')
  })

  test('forwards the ref to the select', () => {
    const ref = createRef<HTMLSelectElement>()

    render(<SelectField ref={ref} label="Role" options={OPTIONS} />)

    expect(ref.current).toBe(screen.getByLabelText('Role'))
  })

  test('draws a decorative arrow that the screen reader skips', () => {
    const { container } = render(<SelectField label="Role" options={OPTIONS} />)

    const arrow = container.querySelector('svg')

    expect(arrow).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByLabelText('Role').parentElement).toContainElement(arrow)
  })
})
