import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { PopoverChip } from './popover-chip'

interface RenderChipOptions {
  valueText?: string
  hasError?: boolean
}

function renderChip({ valueText, hasError }: RenderChipOptions = {}) {
  render(
    <PopoverChip label="Status" valueText={valueText} hasError={hasError}>
      <label>
        Pick
        <select defaultValue="a">
          <option value="a">A</option>
          <option value="b">B</option>
        </select>
      </label>
    </PopoverChip>,
  )

  return screen.getByRole('button', { name: /^Status/ })
}

describe('PopoverChip', () => {
  test('shows the value and names the button with the label and the value', () => {
    const button = renderChip({ valueText: 'Done' })

    expect(button).toHaveTextContent('Done')
    expect(button).toHaveAccessibleName('Status: Done')
    expect(button).not.toHaveAttribute('data-empty')
  })

  test('shows the label in muted text when there is no value', () => {
    const button = renderChip()

    expect(button).toHaveTextContent('Status')
    expect(button).toHaveAccessibleName('Status')
    expect(button).toHaveAttribute('data-empty', 'true')
  })

  test('opens the panel with the content on click and focuses its first control', () => {
    const button = renderChip({ valueText: 'Done' })

    expect(button).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(button)

    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByLabelText('Pick', { selector: 'select' })).toHaveFocus()
  })

  test('closes after a select inside it has changed', () => {
    const button = renderChip({ valueText: 'Done' })

    fireEvent.click(button)
    fireEvent.change(screen.getByLabelText('Pick'), { target: { value: 'b' } })

    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  test('closes on Escape and gives the focus back to the chip', () => {
    const button = renderChip({ valueText: 'Done' })

    fireEvent.click(button)

    expect(fireEvent.keyDown(screen.getByLabelText('Pick'), { key: 'Escape' })).toBe(
      false,
    )
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveFocus()
  })

  test('marks the chip when its field has an error', () => {
    const button = renderChip({ hasError: true })

    expect(button).toHaveAttribute('data-invalid', 'true')
  })
})
