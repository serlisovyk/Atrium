import { act, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { useSidebarStore } from '../../sidebar-store'
import { Sidebar } from './sidebar'

const OPEN_ATTRIBUTE = 'data-popover-open'

const MODULE_NAMES = ['Задачі', 'Планувальник', 'Документи', 'Чат']

const COLLAPSE = { name: 'Згорнути панель', hidden: true }
const EXPAND = { name: 'Розгорнути панель', hidden: true }

const TOOLTIP = '[role="tooltip"]'

function itemName(item: HTMLElement) {
  const tooltip = item.querySelector(TOOLTIP)?.textContent ?? ''

  return item.textContent.replace(tooltip, '').replace('скоро', '')
}

function tooltipOf(name: string) {
  const tooltip = screen
    .getByRole('link', { name, hidden: true })
    .closest('li')
    ?.querySelector(TOOLTIP)

  if (!tooltip) throw new Error(`No tooltip for ${name}`)

  return tooltip
}

function keysOf(tooltip: Element) {
  return Array.from(
    tooltip.querySelectorAll('kbd'),
    ({ textContent }) => textContent,
  )
}

async function renderSidebar() {
  await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role="owner" />)
}

describe('Sidebar', () => {
  afterEach(() => {
    localStorage.clear()
    useSidebarStore.setState({ isCollapsed: false })
  })

  test('lists the coming-soon modules as text, not links, each with its badge', async () => {
    await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role="owner" />)

    const navigation = screen.getByRole('navigation', { hidden: true })

    expect(screen.queryByRole('link', { name: 'Задачі', hidden: true })).toBeNull()
    expect(within(navigation).getByText('Задачі')).toBeInTheDocument()
    expect(within(navigation).getByText('Планувальник')).toBeInTheDocument()
    expect(within(navigation).getByText('Документи')).toBeInTheDocument()
    expect(within(navigation).getByText('Чат')).toBeInTheDocument()
    expect(within(navigation).getAllByText('скоро')).toHaveLength(4)
  })

  test('lists the items in the order of the design', async () => {
    await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role="owner" />)

    const navigation = screen.getByRole('navigation', { hidden: true })

    expect(
      within(navigation)
        .getAllByRole('listitem', { hidden: true })
        .map((item) => itemName(item)),
    ).toEqual(['Огляд', ...MODULE_NAMES, 'Учасники', 'Налаштування', 'Журнал'])
  })

  test.each(['owner', 'admin'] as const)(
    'shows a %s the members, settings and log links',
    async (role) => {
      await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role={role} />)

      const navigation = screen.getByRole('navigation', { hidden: true })

      expect(
        within(navigation).getByRole('link', { name: 'Учасники', hidden: true }),
      ).toHaveAttribute('href', '/workspaces/ada-lab/members')
      expect(
        within(navigation).getByRole('link', { name: 'Налаштування', hidden: true }),
      ).toHaveAttribute('href', '/workspaces/ada-lab/settings')
      expect(
        within(navigation).getByRole('link', { name: 'Журнал', hidden: true }),
      ).toHaveAttribute('href', '/workspaces/ada-lab/log')
      expect(within(navigation).getAllByText('скоро')).toHaveLength(4)
    },
  )

  test.each(['member', 'guest'] as const)(
    'shows a %s the members link and no settings or log',
    async (role) => {
      await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role={role} />)

      const navigation = screen.getByRole('navigation', { hidden: true })

      expect(
        within(navigation).getByRole('link', { name: 'Учасники', hidden: true }),
      ).toHaveAttribute('href', '/workspaces/ada-lab/members')
      expect(within(navigation).queryByText('Налаштування')).toBeNull()
      expect(within(navigation).queryByText('Журнал')).toBeNull()
      expect(within(navigation).getAllByText('скоро')).toHaveLength(4)
    },
  )

  test('links the overview to the workspace of the slug', async () => {
    await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role="owner" />)

    expect(
      screen.getByRole('link', { name: 'Огляд', hidden: true }),
    ).toHaveAttribute('href', '/workspaces/ada-lab')
  })

  test('closes the mobile panel after a link is followed', async () => {
    await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role="owner" />)

    const navigation = screen.getByRole('navigation', { hidden: true })

    act(() => navigation.showPopover())

    expect(navigation).toHaveAttribute(OPEN_ATTRIBUTE)

    fireEvent.click(
      within(navigation).getByRole('link', { name: 'Огляд', hidden: true }),
    )

    expect(navigation).not.toHaveAttribute(OPEN_ATTRIBUTE)
  })

  describe('shortcuts', () => {
    test.each(['Огляд', 'Учасники', 'Налаштування', 'Журнал'])(
      'gives the %s link no aria-keyshortcuts, a space would read as alternatives',
      async (name) => {
        await renderSidebar()

        expect(screen.getByRole('link', { name, hidden: true })).not.toHaveAttribute(
          'aria-keyshortcuts',
        )
      },
    )

    test('shows only the keys in the tooltip when expanded, not the name', async () => {
      stubMatchMedia(true)

      await renderSidebar()

      const tooltip = tooltipOf('Учасники')

      fireEvent.focus(screen.getByRole('link', { name: 'Учасники', hidden: true }))

      expect(tooltip).toHaveAttribute(OPEN_ATTRIBUTE)
      expect(tooltip).toHaveTextContent(/^GM$/)
      expect(keysOf(tooltip)).toEqual(['G', 'M'])
    })

    test('shows the name and the keys in the tooltip when collapsed', async () => {
      stubMatchMedia(true)
      useSidebarStore.setState({ isCollapsed: true })

      await renderSidebar()

      const tooltip = tooltipOf('Журнал')

      expect(tooltip).toHaveTextContent(/^ЖурналGL$/)
      expect(keysOf(tooltip)).toEqual(['G', 'L'])
    })

    test('gives a coming-soon item no keys', async () => {
      await renderSidebar()

      expect(
        screen
          .getByText('Задачі', { selector: 'span' })
          .closest('li')
          ?.querySelector('kbd'),
      ).toBeNull()
    })
  })

  describe('collapse', () => {
    async function renderCollapsed() {
      stubMatchMedia(true)
      useSidebarStore.setState({ isCollapsed: true })

      await renderSidebar()
    }

    test('offers a button that names the action and points at the sidebar', async () => {
      stubMatchMedia(true)

      await renderSidebar()

      const button = screen.getByRole('button', COLLAPSE)

      expect(button).toHaveAttribute('aria-expanded', 'true')
      expect(button).toHaveAttribute('aria-controls', 'sidebar')
    })

    test('collapses and expands with the button, renaming it', async () => {
      stubMatchMedia(true)

      await renderSidebar()

      fireEvent.click(screen.getByRole('button', COLLAPSE))

      const expand = screen.getByRole('button', EXPAND)

      expect(expand).toHaveAttribute('aria-expanded', 'false')

      fireEvent.click(expand)

      expect(screen.getByRole('button', COLLAPSE)).toHaveAttribute(
        'aria-expanded',
        'true',
      )
    })

    test('keeps the accessible name of every link when collapsed', async () => {
      await renderCollapsed()

      for (const name of ['Огляд', 'Учасники', 'Налаштування', 'Журнал']) {
        expect(screen.getByRole('link', { name, hidden: true })).toBeInTheDocument()
      }
    })

    test('shows the name of a link as a tooltip on keyboard focus', async () => {
      await renderCollapsed()

      const tooltip = screen.getByText('Огляд', { selector: TOOLTIP })

      expect(tooltip).not.toHaveAttribute(OPEN_ATTRIBUTE)

      fireEvent.focus(screen.getByRole('link', { name: 'Огляд', hidden: true }))

      expect(tooltip).toHaveAttribute(OPEN_ATTRIBUTE)
    })

    test('shows the name of a coming-soon item as a tooltip on hover', async () => {
      await renderCollapsed()

      const tooltip = screen.getByText('Задачі', { selector: TOOLTIP })

      fireEvent.mouseEnter(tooltip.previousElementSibling ?? tooltip)

      expect(tooltip).toHaveAttribute(OPEN_ATTRIBUTE)
    })

    test('shows no tooltip while expanded for an item without keys', async () => {
      stubMatchMedia(true)

      await renderSidebar()

      expect(screen.queryByText('Задачі', { selector: TOOLTIP })).toBeNull()
    })

    test('stays expanded below the desktop width whatever is stored', async () => {
      useSidebarStore.setState({ isCollapsed: true })

      await renderSidebar()

      expect(screen.getByRole('button', COLLAPSE)).toBeInTheDocument()
    })
  })
})
