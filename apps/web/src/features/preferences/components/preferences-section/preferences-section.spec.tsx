import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { i18n, LANGUAGE_STORAGE_KEY } from '@shared/i18n'
import { useAuthStore } from '@shared/session'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { countRequests } from '@shared/testing/count-requests'
import { renderWithProviders } from '@shared/testing/render-with-providers'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { DEFAULT_THEME } from '../../constants'
import { useThemeStore } from '../../theme-store'
import { PreferencesSection } from './preferences-section'

const ACCOUNT_PATH = '/api/v1/account'

function stubAccount() {
  return stubFetchHandler(() => Response.json({ user: AUTH_RESPONSE.user }))
}

describe('PreferencesSection', () => {
  afterEach(() => {
    localStorage.clear()
    useThemeStore.setState({ theme: DEFAULT_THEME })
    document.documentElement.removeAttribute('data-theme')
    void i18n.changeLanguage('uk')
  })

  test('holds the language and theme switches under its heading', () => {
    renderWithProviders(<PreferencesSection />)

    expect(
      screen.getByRole('heading', { level: 2, name: 'Мова й тема' }),
    ).toBeVisible()
    expect(
      screen.getByText('Вибір зберігається в акаунті й діє на всіх пристроях.'),
    ).toBeVisible()
  })

  test('puts the language and the theme in separate blocks with their own captions', () => {
    renderWithProviders(<PreferencesSection />)

    const language = screen.getByRole('group', { name: 'Мова' })
    const theme = screen.getByRole('group', { name: 'Тема' })

    expect(within(language).getByText('Мова')).toBeVisible()
    expect(within(theme).getByText('Тема')).toBeVisible()
    expect(
      within(language).getByRole('radio', { name: 'English' }),
    ).toBeInTheDocument()
    expect(
      within(language).queryByRole('radio', { name: 'Темна' }),
    ).not.toBeInTheDocument()
    expect(within(theme).getByRole('radio', { name: 'Темна' })).toBeInTheDocument()
  })

  test('offers the languages and the themes with the current ones checked', () => {
    renderWithProviders(<PreferencesSection />)

    const language = screen.getByRole('group', { name: 'Мова' })
    const theme = screen.getByRole('group', { name: 'Тема' })

    expect(
      within(language)
        .getAllByRole('radio')
        .map((radio) => radio.parentElement?.textContent),
    ).toEqual(['Українська', 'English'])
    expect(
      within(theme)
        .getAllByRole('radio')
        .map((radio) => radio.parentElement?.textContent),
    ).toEqual(['Системна', 'Світла', 'Темна'])
    expect(screen.getByRole('radio', { name: 'Українська' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Системна' })).toBeChecked()
  })

  test('has the accessibility settings in a section of its own after the language and the theme', () => {
    renderWithProviders(<PreferencesSection />)

    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual(['Мова й тема', 'Доступність'])
    expect(screen.getByRole('radiogroup', { name: 'Розмір тексту' })).toBeVisible()
  })

  test('choosing a theme applies it and saves only the theme', async () => {
    const fetchMock = stubAccount()

    useAuthStore.getState().setAccessToken('fresh-token')
    renderWithProviders(<PreferencesSection />)

    fireEvent.click(screen.getByRole('radio', { name: 'Темна' }))

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(screen.getByRole('radio', { name: 'Темна' })).toBeChecked()

    await waitFor(() => expect(countRequests(fetchMock, ACCOUNT_PATH)).toBe(1))

    const request = fetchMock.mock.calls[0]?.[0]

    expect(request?.method).toBe('PATCH')
    expect(await request?.json()).toEqual({ theme: 'dark' })
  })

  test('choosing English switches the interface and saves only the language', async () => {
    const fetchMock = stubAccount()

    useAuthStore.getState().setAccessToken('fresh-token')
    renderWithProviders(<PreferencesSection />)

    fireEvent.click(screen.getByRole('radio', { name: 'English' }))

    expect(
      await screen.findByRole('radiogroup', { name: 'Language' }),
    ).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('en')
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')

    await waitFor(() => expect(countRequests(fetchMock, ACCOUNT_PATH)).toBe(1))

    const request = fetchMock.mock.calls[0]?.[0]

    expect(await request?.json()).toEqual({ language: 'en' })
  })
})
