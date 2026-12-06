import { fireEvent, render, screen } from '@testing-library/react'
import { Moon, Sun } from 'lucide-react'
import { describe, expect, test, vi } from 'vitest'
import type { SegmentedSwitchProps } from '../../types'
import { SegmentedSwitch } from './segmented-switch'

const OPTIONS = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System' },
]

function renderSwitch(props: Partial<SegmentedSwitchProps<string>> = {}) {
  const onChange = vi.fn()

  render(
    <SegmentedSwitch
      label="Theme"
      options={OPTIONS}
      value="dark"
      onChange={onChange}
      {...props}
    />,
  )

  return onChange
}

describe('SegmentedSwitch', () => {
  test('is a named radio group with a radio per option', () => {
    renderSwitch()

    const group = screen.getByRole('radiogroup', { name: 'Theme' })

    expect(group).toBeInTheDocument()
    expect(
      screen.getAllByRole('radio').map((radio) => radio.parentElement?.textContent),
    ).toEqual(['Light', 'Dark', 'System'])
  })

  test('checks only the option of the value', () => {
    renderSwitch()

    expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Light' })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: 'System' })).not.toBeChecked()
  })

  test('reports the value of a clicked option', () => {
    const onChange = renderSwitch()

    fireEvent.click(screen.getByRole('radio', { name: 'System' }))

    expect(onChange).toHaveBeenCalledExactlyOnceWith('system')
  })

  test('moves the choice and the focus with the arrow keys', () => {
    const onChange = renderSwitch()

    fireEvent.keyDown(screen.getByRole('radio', { name: 'Dark' }), {
      key: 'ArrowRight',
    })

    expect(onChange).toHaveBeenCalledExactlyOnceWith('system')
    expect(screen.getByRole('radio', { name: 'System' })).toHaveFocus()
  })

  test('moves back with ArrowLeft and ArrowUp, forward with ArrowDown', () => {
    const onChange = renderSwitch()
    const dark = screen.getByRole('radio', { name: 'Dark' })

    fireEvent.keyDown(dark, { key: 'ArrowLeft' })
    fireEvent.keyDown(dark, { key: 'ArrowUp' })
    fireEvent.keyDown(dark, { key: 'ArrowDown' })

    expect(onChange.mock.calls).toEqual([['light'], ['light'], ['system']])
  })

  test('wraps around at both ends', () => {
    const last = renderSwitch({ value: 'system' })

    fireEvent.keyDown(screen.getByRole('radio', { name: 'System' }), {
      key: 'ArrowRight',
    })

    expect(last).toHaveBeenCalledExactlyOnceWith('light')
  })

  test('ignores other keys', () => {
    const onChange = renderSwitch()

    fireEvent.keyDown(screen.getByRole('radio', { name: 'Dark' }), { key: 'a' })

    expect(onChange).not.toHaveBeenCalled()
  })

  test('puts the highlight under the checked option', () => {
    renderSwitch()

    const group = screen.getByRole('radiogroup')

    expect(group.style.getPropertyValue('--segment-count')).toBe('3')
    expect(group.style.getPropertyValue('--segment-index')).toBe('1')
  })

  test('ignores clicks and keys when disabled', () => {
    const onChange = renderSwitch({ isDisabled: true })

    fireEvent.click(screen.getByRole('radio', { name: 'System' }))
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Dark' }), {
      key: 'ArrowRight',
    })

    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeDisabled()
    expect(onChange).not.toHaveBeenCalled()
  })
})
