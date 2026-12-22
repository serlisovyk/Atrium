import { screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { FILE_PURPOSE } from '@atrium/shared'
import { renderWithProviders } from '@shared/testing/render-with-providers'
import { PictureSettings } from './picture-settings'
import type { PictureSettingsProps } from '../../types'

const PROPS: PictureSettingsProps = {
  target: { purpose: FILE_PURPOSE.WORKSPACE_ICON, slug: 'ada-lab' },
  picture: <span>current picture</span>,
  details: <p>beside it</p>,
  hasPicture: true,
  canChange: true,
  texts: {
    changeLabel: 'Change the logo',
    removeLabel: 'Remove the logo',
    removeTitle: 'Remove the logo?',
    removeDescription: 'The default comes back.',
  },
  save: { setPicture: vi.fn(), isPending: false, error: null, reset: vi.fn() },
  removal: {
    removePicture: vi.fn(),
    isPending: false,
    isError: false,
    reset: vi.fn(),
  },
}

describe('PictureSettings', () => {
  test('names the actions after what the picture belongs to', () => {
    renderWithProviders(<PictureSettings {...PROPS} />)

    expect(
      screen.getByRole('button', { name: 'Change the logo' }),
    ).toHaveTextContent('Змінити')
    expect(
      screen.getByRole('button', { name: 'Remove the logo' }),
    ).toHaveTextContent('Прибрати')
    expect(screen.getByText('current picture')).toBeVisible()
    expect(screen.getByText('beside it')).toBeVisible()
  })

  test('offers no removal without a picture', () => {
    renderWithProviders(<PictureSettings {...PROPS} hasPicture={false} />)

    expect(
      screen.queryByRole('button', { name: 'Remove the logo' }),
    ).not.toBeInTheDocument()
  })

  test('only shows the picture when it may not be changed', () => {
    renderWithProviders(<PictureSettings {...PROPS} canChange={false} />)

    expect(screen.getByText('current picture')).toBeVisible()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
