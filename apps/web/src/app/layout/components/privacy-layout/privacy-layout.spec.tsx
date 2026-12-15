import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'

const GUEST = { isSignedIn: false }

describe('PrivacyLayout', () => {
  test('opens for a guest in the current language, under one heading', async () => {
    await renderRoute('/privacy', GUEST)

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Конфіденційність' }),
    ).toBeVisible()
    expect(screen.getByText('Остання зміна: 15 груд. 2026 р.')).toBeVisible()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Які дані зберігає сервер' }),
    ).toBeVisible()
  })

  test('changes the text and the date with the language', async () => {
    await renderRoute('/privacy', GUEST)

    fireEvent.click(
      screen.getByRole('menuitemradio', { name: 'English', hidden: true }),
    )

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Privacy' }),
    ).toBeVisible()
    expect(screen.getByText('Last updated: Dec 15, 2026')).toBeVisible()
    expect(
      screen.getByRole('heading', { level: 2, name: 'What the server stores' }),
    ).toBeVisible()
  })

  test('offers a guest to sign in and a signed in user to go back to the app', async () => {
    await renderRoute('/privacy', GUEST)

    expect(await screen.findByRole('link', { name: 'Увійти' })).toHaveAttribute(
      'href',
      '/login',
    )
  })

  test('opens with a session too and shows the way back to the app', async () => {
    await renderRoute('/privacy')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Конфіденційність' }),
    ).toBeVisible()
    expect(screen.getByRole('link', { name: 'До застосунку' })).toHaveAttribute(
      'href',
      '/',
    )
  })

  test('sets the tab title', async () => {
    await renderRoute('/privacy', GUEST)

    await waitFor(() => expect(document.title).toBe('Конфіденційність · Atrium'))
  })
})
