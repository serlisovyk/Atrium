import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { i18n } from '@shared/i18n'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { PrivacyLink } from './privacy-link'

describe('PrivacyLink', () => {
  test('links to the privacy page in the current language', async () => {
    await renderWithRouter(<PrivacyLink />)

    expect(screen.getByRole('link', { name: 'Конфіденційність' })).toHaveAttribute(
      'href',
      '/privacy',
    )
  })

  test('is named in English after a language change', async () => {
    await i18n.changeLanguage('en')

    await renderWithRouter(<PrivacyLink />)

    expect(screen.getByRole('link', { name: 'Privacy' })).toBeVisible()
  })
})
