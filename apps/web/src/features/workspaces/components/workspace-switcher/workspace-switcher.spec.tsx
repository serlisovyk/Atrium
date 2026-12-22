import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { ICON_URL, WORKSPACE, stubWorkspacesApi } from '../../testing'
import { WorkspaceSwitcher } from './workspace-switcher'

const TRIGGER_NAME = 'Простори'

describe('WorkspaceSwitcher', () => {
  test('lists the workspaces of the person and the create item', async () => {
    stubWorkspacesApi()

    await renderWithRouter(<WorkspaceSwitcher />)

    expect(screen.getByRole('button', { name: TRIGGER_NAME })).toHaveAttribute(
      'aria-haspopup',
      'menu',
    )
    expect(
      await screen.findByRole('menuitemradio', { name: 'Ada Lab', hidden: true }),
    ).toHaveAttribute('aria-checked', 'false')
    expect(
      screen.getByRole('menuitemradio', { name: 'Study Group', hidden: true }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('menuitem', { name: 'Створити простір', hidden: true }),
    ).toBeInTheDocument()
  })

  test('shows the icon of a workspace in its item and keeps the name', async () => {
    stubWorkspacesApi([{ ...WORKSPACE, iconUrl: ICON_URL }])

    await renderWithRouter(<WorkspaceSwitcher />)

    const item = await screen.findByRole('menuitemradio', {
      name: 'Ada Lab',
      hidden: true,
    })

    expect(item.querySelector('[role="img"] img')).toHaveAttribute('src', ICON_URL)
  })

  test('offers only the create item to a person without a workspace', async () => {
    stubWorkspacesApi([])

    await renderWithRouter(<WorkspaceSwitcher />)

    expect(
      await screen.findByRole('menuitem', {
        name: 'Створити простір',
        hidden: true,
      }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('menuitemradio', { hidden: true })).toBeNull()
  })

  test('opens the create dialog from the create item, and closes it', async () => {
    stubWorkspacesApi()

    await renderWithRouter(<WorkspaceSwitcher />)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    fireEvent.click(
      await screen.findByRole('menuitem', {
        name: 'Створити простір',
        hidden: true,
      }),
    )

    const dialog = screen.getByRole('dialog', { name: 'Створити простір' })

    expect(dialog).toBeInTheDocument()
    expect(screen.getByLabelText('Назва')).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Закрити' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
