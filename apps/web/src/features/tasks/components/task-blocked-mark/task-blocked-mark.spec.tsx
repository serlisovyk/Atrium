import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { TaskBlockedMark } from './task-blocked-mark'

const HINT = 'Чекає на іншу незакриту задачу. Яку саме, видно в зв’язках задачі'

describe('TaskBlockedMark', () => {
  test('says the task is blocked', () => {
    render(<TaskBlockedMark />)

    expect(screen.getByText('Заблоковано')).toBeVisible()
  })

  test('shows the hint as a tooltip on hover', () => {
    render(<TaskBlockedMark />)

    const tooltip = screen.getByRole('tooltip', { hidden: true })

    expect(tooltip).toHaveTextContent(HINT)
    expect(tooltip).not.toHaveAttribute('data-popover-open')

    fireEvent.mouseEnter(screen.getByText('Заблоковано'))

    expect(tooltip).toHaveAttribute('data-popover-open')
  })

  test('gives the hint to a screen reader next to the label', () => {
    render(<TaskBlockedMark />)

    expect(screen.getAllByText(HINT)).toHaveLength(2)
  })

  test('takes no keyboard focus and has no native title', () => {
    const { container } = render(<TaskBlockedMark />)

    expect(container.querySelector('[tabindex]')).toBeNull()
    expect(container.querySelector('[role="note"]')).toBeNull()
    expect(container.querySelector('[title]')).toBeNull()
  })
})
