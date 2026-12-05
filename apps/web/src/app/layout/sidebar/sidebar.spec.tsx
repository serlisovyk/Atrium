import { act, fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { Sidebar } from './sidebar'

const OPEN_ATTRIBUTE = 'data-popover-open'

const MODULE_NAMES = ['Задачі', 'Планувальник', 'Документи', 'Чат']

describe('Sidebar', () => {
  test('lists the coming-soon modules as text, not links, each with its badge', async () => {
    await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role="owner" />)

    const navigation = screen.getByRole('navigation', { hidden: true })

    expect(screen.queryByRole('link', { name: 'Задачі', hidden: true })).toBeNull()
    expect(within(navigation).getByText('Задачі')).toBeInTheDocument()
    expect(within(navigation).getByText('Планувальник')).toBeInTheDocument()
    expect(within(navigation).getByText('Документи')).toBeInTheDocument()
    expect(within(navigation).getByText('Чат')).toBeInTheDocument()
    expect(within(navigation).getAllByText('скоро')).toHaveLength(6)
  })

  test('lists the items in the order of the design', async () => {
    await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role="owner" />)

    const navigation = screen.getByRole('navigation', { hidden: true })

    expect(
      within(navigation)
        .getAllByRole('listitem', { hidden: true })
        .map(({ textContent }) => textContent.replace('скоро', '')),
    ).toEqual(['Огляд', ...MODULE_NAMES, 'Учасники', 'Налаштування', 'Журнал'])
  })

  test.each(['owner', 'admin'] as const)(
    'shows a %s the members link and the settings and log as coming soon',
    async (role) => {
      await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role={role} />)

      const navigation = screen.getByRole('navigation', { hidden: true })

      expect(
        within(navigation).getByRole('link', { name: 'Учасники', hidden: true }),
      ).toHaveAttribute('href', '/w/ada-lab/members')
      expect(within(navigation).getByText('Налаштування')).toBeInTheDocument()
      expect(within(navigation).getByText('Журнал')).toBeInTheDocument()
      expect(
        screen.queryByRole('link', { name: 'Налаштування', hidden: true }),
      ).toBeNull()
      expect(screen.queryByRole('link', { name: 'Журнал', hidden: true })).toBeNull()
      expect(within(navigation).getAllByText('скоро')).toHaveLength(6)
    },
  )

  test.each(['member', 'guest'] as const)(
    'shows a %s the members link only',
    async (role) => {
      await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role={role} />)

      const navigation = screen.getByRole('navigation', { hidden: true })

      expect(
        within(navigation).getByRole('link', { name: 'Учасники', hidden: true }),
      ).toHaveAttribute('href', '/w/ada-lab/members')
      expect(within(navigation).queryByText('Налаштування')).toBeNull()
      expect(within(navigation).queryByText('Журнал')).toBeNull()
      expect(within(navigation).getAllByText('скоро')).toHaveLength(4)
    },
  )

  test('links the overview to the workspace of the slug', async () => {
    await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role="owner" />)

    expect(
      screen.getByRole('link', { name: 'Огляд', hidden: true }),
    ).toHaveAttribute('href', '/w/ada-lab')
  })

  test('closes the mobile panel after a link is followed', async () => {
    await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role="owner" />)

    const navigation = screen.getByRole('navigation', { hidden: true })

    act(() => {
      navigation.showPopover()
    })

    expect(navigation).toHaveAttribute(OPEN_ATTRIBUTE)

    fireEvent.click(
      within(navigation).getByRole('link', { name: 'Огляд', hidden: true }),
    )

    expect(navigation).not.toHaveAttribute(OPEN_ATTRIBUTE)
  })
})
