import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { Menu } from './menu'
import { MenuGroup } from './menu-group'
import { MenuItem } from './menu-item'
import { MenuItemRadio } from './menu-item-radio'

function renderMenu(onSelect = vi.fn()) {
  render(
    <Menu label="Theme" trigger="Theme">
      <MenuItem onSelect={onSelect}>First</MenuItem>
      <MenuItem onSelect={onSelect}>Second</MenuItem>
      <MenuItem onSelect={onSelect}>Third</MenuItem>
    </Menu>,
  )

  return screen.getByRole('button', { name: 'Theme' })
}

function openMenu() {
  const button = renderMenu()

  fireEvent.click(button)

  return button
}

describe('Menu', () => {
  test('names its button with the label and marks it as a menu button', () => {
    const button = renderMenu()

    expect(button).toHaveAttribute('aria-haspopup', 'menu')
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  test('opens on click and moves focus to the first item', () => {
    const button = openMenu()

    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getAllByRole('menuitem', { hidden: true })[0]).toHaveFocus()
  })

  test('moves focus with ArrowDown, ArrowUp, Home and End, wrapping at both ends', () => {
    openMenu()
    const menu = screen.getByRole('menu', { hidden: true })
    const [first, second, third] = screen.getAllByRole('menuitem', {
      hidden: true,
    })

    fireEvent.keyDown(menu, { key: 'ArrowDown' })
    expect(second).toHaveFocus()

    fireEvent.keyDown(menu, { key: 'End' })
    expect(third).toHaveFocus()

    fireEvent.keyDown(menu, { key: 'ArrowDown' })
    expect(first).toHaveFocus()

    fireEvent.keyDown(menu, { key: 'ArrowUp' })
    expect(third).toHaveFocus()

    fireEvent.keyDown(menu, { key: 'Home' })
    expect(first).toHaveFocus()
  })

  test('leaves a key it does not handle to the browser', () => {
    openMenu()
    const menu = screen.getByRole('menu', { hidden: true })
    const [first] = screen.getAllByRole('menuitem', { hidden: true })

    const isNotPrevented = fireEvent.keyDown(menu, { key: 'Tab' })

    expect(isNotPrevented).toBe(true)
    expect(first).toHaveFocus()
  })

  test('calls onSelect and closes when an item is chosen by click', () => {
    const onSelect = vi.fn()
    const button = renderMenu(onSelect)

    fireEvent.click(button)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Second', hidden: true }))

    expect(onSelect).toHaveBeenCalledOnce()
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  test('calls onSelect and closes when an item is chosen by Enter', () => {
    const onSelect = vi.fn()
    const button = renderMenu(onSelect)

    fireEvent.click(button)
    fireEvent.keyDown(
      screen.getByRole('menuitem', { name: 'Third', hidden: true }),
      { key: 'Enter' },
    )

    expect(onSelect).toHaveBeenCalledOnce()
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  test('returns the focus to its button after a choice', () => {
    const button = openMenu()

    fireEvent.click(screen.getByRole('menuitem', { name: 'Second', hidden: true }))

    expect(button).toHaveFocus()
  })

  test('marks the checked radio item', () => {
    render(
      <Menu label="Theme" trigger="Theme">
        <MenuItemRadio isChecked onSelect={vi.fn()}>
          Light
        </MenuItemRadio>
        <MenuItemRadio isChecked={false} onSelect={vi.fn()}>
          Dark
        </MenuItemRadio>
      </Menu>,
    )

    expect(
      screen.getByRole('menuitemradio', { name: 'Light', hidden: true }),
    ).toHaveAttribute('aria-checked', 'true')
    expect(
      screen.getByRole('menuitemradio', { name: 'Dark', hidden: true }),
    ).toHaveAttribute('aria-checked', 'false')
  })
})

describe('Menu tooltip', () => {
  test('shows the given text next to the button only when asked for', () => {
    const { rerender } = render(
      <Menu label="Theme" trigger="icon">
        <MenuItem onSelect={vi.fn()}>Light</MenuItem>
      </Menu>,
    )

    expect(screen.queryByRole('tooltip', { hidden: true })).not.toBeInTheDocument()

    rerender(
      <Menu label="Theme" trigger="icon" tooltip="Theme">
        <MenuItem onSelect={vi.fn()}>Light</MenuItem>
      </Menu>,
    )

    expect(screen.getByRole('tooltip', { hidden: true })).toHaveTextContent('Theme')
  })
})

describe('MenuGroup', () => {
  test('names a group of items by its visible label', () => {
    render(
      <Menu label="Appearance" trigger="Appearance">
        <MenuGroup label="Theme">
          <MenuItemRadio isChecked onSelect={vi.fn()}>
            Light
          </MenuItemRadio>
        </MenuGroup>
      </Menu>,
    )

    const group = screen.getByRole('group', { name: 'Theme', hidden: true })

    expect(
      within(group).getByRole('menuitemradio', { name: 'Light', hidden: true }),
    ).toBeChecked()
    expect(within(group).getByText('Theme')).toBeInTheDocument()
  })

  test('keeps the arrows moving across the groups', () => {
    render(
      <Menu label="Appearance" trigger="Appearance">
        <MenuGroup label="Language">
          <MenuItem onSelect={vi.fn()}>First</MenuItem>
        </MenuGroup>
        <MenuGroup label="Theme">
          <MenuItem onSelect={vi.fn()}>Second</MenuItem>
        </MenuGroup>
      </Menu>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Appearance' }))
    fireEvent.keyDown(screen.getByRole('menu', { hidden: true }), {
      key: 'ArrowDown',
    })

    expect(
      screen.getByRole('menuitem', { name: 'Second', hidden: true }),
    ).toHaveFocus()
  })
})
