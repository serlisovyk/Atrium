import { act, fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { Sidebar } from './sidebar'

const OPEN_ATTRIBUTE = 'data-popover-open'

describe('Sidebar', () => {
  test('lists the coming-soon modules as text, not links, each with its badge', async () => {
    await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" />)

    const navigation = screen.getByRole('navigation', { hidden: true })

    expect(screen.queryByRole('link', { name: 'Задачі', hidden: true })).toBeNull()
    expect(within(navigation).getByText('Задачі')).toBeInTheDocument()
    expect(within(navigation).getByText('Планувальник')).toBeInTheDocument()
    expect(within(navigation).getByText('Документи')).toBeInTheDocument()
    expect(within(navigation).getByText('Чат')).toBeInTheDocument()
    expect(within(navigation).getAllByText('скоро')).toHaveLength(4)
  })

  test('links the overview to the workspace of the slug', async () => {
    await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" />)

    expect(
      screen.getByRole('link', { name: 'Огляд', hidden: true }),
    ).toHaveAttribute('href', '/w/ada-lab')
  })

  test('closes the mobile panel after a link is followed', async () => {
    await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" />)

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
