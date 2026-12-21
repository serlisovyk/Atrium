import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { ACCESS_TOKEN_SCOPE, type AccessToken } from '@atrium/shared'
import { renderWithProviders } from '@shared/testing/render-with-providers'
import {
  ACCESS_TOKEN_FIXTURE,
  REVOKED_ACCESS_TOKEN_FIXTURE,
  SECRET_TOKEN,
  stubAccessTokensApi,
} from '../../testing'
import { AccessTokensScreen } from './access-tokens-screen'

const EXPIRED_TOKEN: AccessToken = {
  ...ACCESS_TOKEN_FIXTURE,
  id: '0195d6c0-0000-7000-8000-0000000000a3',
  name: 'Expired token',
  expiresAt: '2026-12-01T10:00:00.000Z',
}

function renderScreen(tokens: readonly AccessToken[] = []) {
  const api = stubAccessTokensApi(tokens)

  renderWithProviders(<AccessTokensScreen />)

  return api
}

function getRow(name: string) {
  const row = screen
    .getAllByRole('listitem')
    .find((item) => within(item).queryByText(name))

  if (!row) throw new Error(`No row for ${name}`)

  return row
}

describe('AccessTokensScreen', () => {
  test('shows a skeleton while the tokens load', () => {
    renderScreen()

    expect(
      screen.getByRole('status', { name: 'Завантаження токенів' }),
    ).toBeInTheDocument()
  })

  test('shows the load error with a retry that loads again', async () => {
    const { failList } = renderScreen()

    failList(true)

    expect(await screen.findByText('Не вдалося завантажити токени')).toBeVisible()

    failList(false)

    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(await screen.findByText('Токенів поки немає')).toBeVisible()
  })

  test('shows the empty state with the create button', async () => {
    renderScreen()

    expect(await screen.findByText('Токенів поки немає')).toBeVisible()
    expect(screen.getAllByRole('button', { name: 'Створити токен' })).toHaveLength(1)
  })

  test('keeps the secret on screen when the first token turns the empty list into a filled one', async () => {
    renderScreen()

    await screen.findByText('Токенів поки немає')

    fireEvent.click(screen.getByRole('button', { name: 'Створити токен' }))
    fireEvent.change(screen.getByLabelText('Назва'), {
      target: { value: 'Claude Desktop' },
    })
    fireEvent.click(screen.getByRole('checkbox', { name: 'Задачі: Читання' }))
    fireEvent.click(screen.getByRole('button', { name: 'Створити' }))

    expect(await screen.findByLabelText('Ваш токен')).toHaveValue(SECRET_TOKEN)
    expect(await screen.findByText('Claude Desktop')).toBeVisible()
    expect(screen.getByLabelText('Ваш токен')).toBeVisible()
  })

  test('lists a token with its prefix, scopes, term and last use', async () => {
    renderScreen([ACCESS_TOKEN_FIXTURE])

    const row = within(await screen.findByRole('listitem'))

    expect(row.getByText('Claude Desktop')).toBeVisible()
    expect(row.getByText('atr_ab12…')).toBeVisible()
    expect(row.getByText('Задачі · читання')).toBeVisible()
    expect(row.getByText('Задачі · запис')).toBeVisible()
    expect(row.getByText('Без строку')).toBeVisible()
    expect(row.getByText('Не використовувався')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Створити токен' })).toBeVisible()
  })

  test('shows the date of the expiry and of the last use', async () => {
    const token: AccessToken = {
      ...ACCESS_TOKEN_FIXTURE,
      expiresAt: '2027-01-20T10:00:00.000Z',
      lastUsedAt: '2026-12-20T10:00:00.000Z',
    }

    renderScreen([token])

    const row = within(await screen.findByRole('listitem'))

    expect(row.getByText(/^Діє до .*2027/)).toBeVisible()
    expect(row.getByText(/^Востаннє використано .*2026/)).toBeVisible()
  })

  test('marks a revoked token and offers no revoke for it', async () => {
    renderScreen([ACCESS_TOKEN_FIXTURE, REVOKED_ACCESS_TOKEN_FIXTURE])

    await screen.findByText('Old laptop')

    const row = getRow('Old laptop')

    expect(row).toHaveAttribute('data-status', 'revoked')
    expect(within(row).getByText('Відкликано')).toBeVisible()
    expect(
      within(row).queryByRole('button', { name: /^Відкликати токен/ }),
    ).toBeNull()
    expect(getRow('Claude Desktop')).toHaveAttribute('data-status', 'active')
  })

  test('marks an expired token and still lets it be revoked', async () => {
    renderScreen([EXPIRED_TOKEN])

    const row = await screen.findByRole('listitem')

    expect(row).toHaveAttribute('data-status', 'expired')
    expect(within(row).getByText('Прострочений')).toBeVisible()
    expect(within(row).getByText(/^Прострочено .*2026/)).toBeVisible()
    expect(
      within(row).getByRole('button', { name: 'Відкликати токен Expired token' }),
    ).toBeVisible()
  })

  test('appends the next page with show more', async () => {
    const tokens = Array.from({ length: 51 }, (_unused, index): AccessToken => ({
      ...ACCESS_TOKEN_FIXTURE,
      id: `0195d6c0-0000-7000-8000-${String(index).padStart(12, '0')}`,
      name: `Token ${index + 1}`,
      scopes: [ACCESS_TOKEN_SCOPE.ACCOUNT_READ],
    }))

    renderScreen(tokens)

    await screen.findByText('Token 1')

    expect(screen.getAllByRole('listitem')).toHaveLength(50)

    fireEvent.click(screen.getByRole('button', { name: 'Показати ще' }))

    expect(await screen.findByText('Token 51')).toBeVisible()
    expect(screen.getAllByRole('listitem')).toHaveLength(51)
    expect(screen.queryByRole('button', { name: 'Показати ще' })).toBeNull()
  })
})
