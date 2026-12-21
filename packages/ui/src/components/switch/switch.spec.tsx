import { fireEvent, render, screen } from '@testing-library/react'
import { Bell } from 'lucide-react'
import { describe, expect, test, vi } from 'vitest'
import type { SwitchProps } from '../../types'
import { Switch } from './switch'

function renderSwitch(props: Partial<SwitchProps> = {}) {
  const onChange = vi.fn()

  render(<Switch label="Status" isChecked={false} onChange={onChange} {...props} />)

  return onChange
}

describe('Switch', () => {
  test('is a switch named by its label', () => {
    renderSwitch()

    expect(screen.getByRole('switch', { name: 'Status' })).toBeInTheDocument()
  })

  test('reflects the checked state', () => {
    renderSwitch({ isChecked: true })

    expect(screen.getByRole('switch', { name: 'Status' })).toBeChecked()
  })

  test('describes the switch by its description and keeps it out of the name', () => {
    renderSwitch({ description: 'When a status changes' })

    expect(
      screen.getByRole('switch', { name: 'Status' }),
    ).toHaveAccessibleDescription('When a status changes')
  })

  test('reports the new value of a click', () => {
    const onChange = renderSwitch()

    fireEvent.click(screen.getByRole('switch', { name: 'Status' }))

    expect(onChange).toHaveBeenCalledExactlyOnceWith(true)
  })

  test('reports false when a checked switch is clicked', () => {
    const onChange = renderSwitch({ isChecked: true })

    fireEvent.click(screen.getByRole('switch', { name: 'Status' }))

    expect(onChange).toHaveBeenCalledExactlyOnceWith(false)
  })

  test('is disabled for the keyboard and the pointer', () => {
    renderSwitch({ isDisabled: true })

    expect(screen.getByRole('switch', { name: 'Status' })).toBeDisabled()
  })

  test('draws no icon by default', () => {
    renderSwitch()

    expect(document.querySelector('svg')).toBeNull()
  })

  test('draws the icon hidden from assistive technology and keeps the name', () => {
    renderSwitch({ icon: Bell })

    expect(document.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByRole('switch', { name: 'Status' })).toBeInTheDocument()
  })
})
