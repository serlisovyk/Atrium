import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { useAuthStore } from '@shared/session'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { countRequests } from '@shared/testing/count-requests'
import { renderWithProviders } from '@shared/testing/render-with-providers'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { useAccessibilityStore } from '../../accessibility-store'
import { ACCESSIBILITY_STORAGE_KEY, DEFAULT_ACCESSIBILITY } from '../../constants'
import { AccessibilitySettings } from './accessibility-settings'

const ACCOUNT_PATH = '/api/v1/account'

const root = document.documentElement

function stubAccount() {
  return stubFetchHandler(() => Response.json({ user: AUTH_RESPONSE.user }))
}

describe('AccessibilitySettings', () => {
  afterEach(() => {
    localStorage.clear()
    useAccessibilityStore.setState(DEFAULT_ACCESSIBILITY)
    root.removeAttribute('style')
    root.removeAttribute('data-contrast')
    root.removeAttribute('data-links')
    root.removeAttribute('data-motion')
  })

  test('offers three text sizes with the standard one checked', () => {
    renderWithProviders(<AccessibilitySettings />)

    const sizes = screen.getByRole('radiogroup', { name: 'Розмір тексту' })

    expect(
      within(sizes)
        .getAllByRole('radio')
        .map((radio) => radio.parentElement?.textContent),
    ).toEqual(['AСтандартний100%', 'AВеликий112%', 'AДуже великий125%'])
    expect(within(sizes).getByRole('radio', { name: /Стандартний/ })).toBeChecked()
  })

  test('puts the text sizes in one radio group, so that the arrow keys move between them', () => {
    renderWithProviders(<AccessibilitySettings />)

    const names = within(screen.getByRole('radiogroup', { name: 'Розмір тексту' }))
      .getAllByRole('radio')
      .map((radio) => radio.getAttribute('name'))

    expect(new Set(names).size).toBe(1)
    expect(names[0]).toBeTruthy()
  })

  test('offers three switches with an explanation each, all off', () => {
    renderWithProviders(<AccessibilitySettings />)

    expect(screen.getAllByRole('switch')).toHaveLength(3)
    expect(
      screen.getByRole('switch', { name: 'Високий контраст' }),
    ).not.toBeChecked()
    expect(
      screen.getByRole('switch', { name: 'Підкреслювати посилання' }),
    ).not.toBeChecked()
    expect(
      screen.getByRole('switch', { name: 'Менше анімацій' }),
    ).toHaveAccessibleDescription(
      'Вимикає анімації застосунку. Налаштування системи враховується завжди.',
    )
  })

  test('choosing a large text sets 112% and keeps it after a reload', async () => {
    renderWithProviders(<AccessibilitySettings />)

    fireEvent.click(screen.getByRole('radio', { name: /^Великий/ }))

    expect(root.style.fontSize).toBe('112%')
    expect(screen.getByRole('radio', { name: /^Великий/ })).toBeChecked()

    root.removeAttribute('style')
    await useAccessibilityStore.persist.rehydrate()

    expect(root.style.fontSize).toBe('112%')
  })

  test('choosing a very large text sets 125%', () => {
    renderWithProviders(<AccessibilitySettings />)

    fireEvent.click(screen.getByRole('radio', { name: /^Дуже великий/ }))

    expect(root.style.fontSize).toBe('125%')
  })

  test('the contrast switch sets data-contrast and turns it off again', () => {
    renderWithProviders(<AccessibilitySettings />)

    fireEvent.click(screen.getByRole('switch', { name: 'Високий контраст' }))

    expect(root).toHaveAttribute('data-contrast', 'more')
    expect(screen.getByRole('switch', { name: 'Високий контраст' })).toBeChecked()

    fireEvent.click(screen.getByRole('switch', { name: 'Високий контраст' }))

    expect(root).not.toHaveAttribute('data-contrast')
  })

  test('the links switch sets data-links and the motion switch data-motion', () => {
    renderWithProviders(<AccessibilitySettings />)

    fireEvent.click(screen.getByRole('switch', { name: 'Підкреслювати посилання' }))
    fireEvent.click(screen.getByRole('switch', { name: 'Менше анімацій' }))

    expect(root).toHaveAttribute('data-links', 'underline')
    expect(root).toHaveAttribute('data-motion', 'reduce')
  })

  test('the reset button puts everything back and clears the stored value', () => {
    renderWithProviders(<AccessibilitySettings />)

    fireEvent.click(screen.getByRole('radio', { name: /^Дуже великий/ }))
    fireEvent.click(screen.getByRole('switch', { name: 'Високий контраст' }))
    fireEvent.click(screen.getByRole('switch', { name: 'Менше анімацій' }))

    fireEvent.click(screen.getByRole('button', { name: 'Скинути' }))

    expect(root.style.fontSize).toBe('')
    expect(root).not.toHaveAttribute('data-contrast')
    expect(root).not.toHaveAttribute('data-motion')
    expect(screen.getByRole('radio', { name: /^Стандартний/ })).toBeChecked()
    expect(
      screen.getByRole('switch', { name: 'Високий контраст' }),
    ).not.toBeChecked()
    expect(localStorage.getItem(ACCESSIBILITY_STORAGE_KEY)).toBeNull()
  })

  test('saves only the changed setting on the account for a signed in person', async () => {
    const fetchMock = stubAccount()

    useAuthStore.getState().setAccessToken('fresh-token')
    renderWithProviders(<AccessibilitySettings />)

    fireEvent.click(screen.getByRole('switch', { name: 'Підкреслювати посилання' }))

    await waitFor(() => expect(countRequests(fetchMock, ACCOUNT_PATH)).toBe(1))

    const request = fetchMock.mock.calls[0]?.[0]

    expect(request?.method).toBe('PATCH')
    expect(await request?.json()).toEqual({ underlineLinks: true })
  })

  test('saves all four defaults on the account when it is reset', async () => {
    const fetchMock = stubAccount()

    useAuthStore.getState().setAccessToken('fresh-token')
    renderWithProviders(<AccessibilitySettings />)

    fireEvent.click(screen.getByRole('button', { name: 'Скинути' }))

    await waitFor(() => expect(countRequests(fetchMock, ACCOUNT_PATH)).toBe(1))
    expect(await fetchMock.mock.calls[0]?.[0]?.json()).toEqual(DEFAULT_ACCESSIBILITY)
  })
})
