import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, test } from 'vitest'
import type { TooltipPlacement } from '../../types'
import { Tooltip } from './tooltip'

const OPEN_ATTRIBUTE = 'data-popover-open'

function renderTooltip(
  props: { hint?: ReactNode; placement?: TooltipPlacement } = {},
) {
  render(
    <Tooltip label="Overview" {...props}>
      <a href="/">Go</a>
    </Tooltip>,
  )

  return {
    trigger: screen.getByRole('link', { name: 'Go' }),
    tooltip: screen.getByRole('tooltip', { hidden: true }),
  }
}

describe('Tooltip', () => {
  test('is hidden until the trigger is hovered or focused', () => {
    const { tooltip } = renderTooltip()

    expect(tooltip).toHaveTextContent('Overview')
    expect(tooltip).not.toHaveAttribute(OPEN_ATTRIBUTE)
  })

  test('shows on hover and hides when the pointer leaves', () => {
    const { trigger, tooltip } = renderTooltip()

    fireEvent.mouseEnter(trigger)

    expect(tooltip).toHaveAttribute(OPEN_ATTRIBUTE)

    fireEvent.mouseLeave(trigger)

    expect(tooltip).not.toHaveAttribute(OPEN_ATTRIBUTE)
  })

  test('opens to the right by default', async () => {
    const { trigger, tooltip } = renderTooltip()

    fireEvent.mouseEnter(trigger)

    await waitFor(() => expect(tooltip).toHaveAttribute('data-placement', 'right'))
  })

  test('opens where the placement prop says', async () => {
    const { trigger, tooltip } = renderTooltip({ placement: 'bottom' })

    fireEvent.mouseEnter(trigger)

    await waitFor(() => expect(tooltip).toHaveAttribute('data-placement', 'bottom'))
  })

  test('shows on keyboard focus and hides on blur', () => {
    const { trigger, tooltip } = renderTooltip()

    fireEvent.focus(trigger)

    expect(tooltip).toHaveAttribute(OPEN_ATTRIBUTE)

    fireEvent.blur(trigger)

    expect(tooltip).not.toHaveAttribute(OPEN_ATTRIBUTE)
  })

  test('stays hidden when the focus comes back from a menu that is closing', () => {
    render(
      <div role="menu">
        <button type="button" role="menuitem">
          Light
        </button>
      </div>,
    )

    const menuItem = screen.getByRole('menuitem')

    const { trigger, tooltip } = renderTooltip()

    fireEvent.focus(trigger, { relatedTarget: menuItem })

    expect(tooltip).not.toHaveAttribute(OPEN_ATTRIBUTE)
  })

  test('hides on Escape while the trigger keeps the focus', () => {
    const { trigger, tooltip } = renderTooltip()

    fireEvent.focus(trigger)
    fireEvent.keyDown(trigger, { key: 'Escape' })

    expect(tooltip).not.toHaveAttribute(OPEN_ATTRIBUTE)
  })

  test('renders no tooltip when disabled', () => {
    render(
      <Tooltip label="Overview" isDisabled>
        <a href="/">Go</a>
      </Tooltip>,
    )

    fireEvent.focus(screen.getByRole('link', { name: 'Go' }))

    expect(screen.queryByRole('tooltip', { hidden: true })).toBeNull()
  })

  test('shows the hint after the label when there is one', () => {
    const { tooltip } = renderTooltip({ hint: 'Ctrl+B' })

    expect(tooltip).toHaveTextContent('OverviewCtrl+B')
  })

  test('renders a hint that is an element, such as keys in kbd', () => {
    const { tooltip } = renderTooltip({ hint: <kbd>G</kbd> })

    expect(tooltip.querySelector('kbd')).toHaveTextContent('G')
  })

  test('renders a label that is an element, with no hint', () => {
    render(
      <Tooltip label={<kbd>G</kbd>}>
        <a href="/">Go</a>
      </Tooltip>,
    )

    expect(screen.getByRole('tooltip', { hidden: true })).toHaveTextContent(/^G$/)
  })

  test('has no hint text when there is none', () => {
    const { tooltip } = renderTooltip()

    expect(tooltip.children).toHaveLength(0)
  })
})
