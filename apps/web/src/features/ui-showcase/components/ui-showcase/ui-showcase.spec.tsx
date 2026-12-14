import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { i18n } from '@shared/i18n'
import { SHOWCASE_SAMPLES } from '../../constants'
import { UiShowcase } from './ui-showcase'

function choose(group: string, option: string) {
  const radio = screen.getByRole('radio', { name: option })

  expect(screen.getByRole('radiogroup', { name: group })).toContainElement(radio)

  fireEvent.click(radio)
}

describe('UiShowcase', () => {
  test('has a page heading, a toolbar and a list of sections', () => {
    render(<UiShowcase />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'UI showcase' }),
    ).toBeVisible()
    expect(screen.getByRole('radiogroup', { name: 'Theme' })).toBeVisible()
    expect(screen.getByRole('radiogroup', { name: 'Language' })).toBeVisible()
    expect(screen.getByRole('radiogroup', { name: 'Width' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Button' })).toHaveAttribute(
      'href',
      '#button',
    )
    expect(screen.getByRole('heading', { level: 2, name: 'Button' })).toBeVisible()
  })

  test('switches the theme of the page and puts it back on leaving', () => {
    const { unmount } = render(<UiShowcase />)

    choose('Theme', 'Dark')

    expect(document.documentElement.dataset.theme).toBe('dark')

    choose('Theme', 'Light')

    expect(document.documentElement.dataset.theme).toBe('light')

    unmount()

    expect(document.documentElement.dataset.theme).toBeUndefined()
  })

  test('switches the language of the samples and puts it back on leaving', async () => {
    const { unmount } = render(<UiShowcase />)

    expect(screen.getAllByText(SHOWCASE_SAMPLES.uk.title)[0]).toBeVisible()

    choose('Language', 'English')

    expect((await screen.findAllByText(SHOWCASE_SAMPLES.en.title))[0]).toBeVisible()
    expect(i18n.language).toBe('en')

    unmount()

    await waitFor(() => expect(i18n.language).toBe('uk'))
  })

  test('limits the width of the sections to a phone and back', () => {
    render(<UiShowcase />)

    const sections = screen.getByRole('region', { name: 'Components' })

    expect(sections).toHaveAttribute('data-width', 'full')

    choose('Width', '390 px')

    expect(sections).toHaveAttribute('data-width', 'narrow')

    choose('Width', 'Full')

    expect(sections).toHaveAttribute('data-width', 'full')
  })
})
