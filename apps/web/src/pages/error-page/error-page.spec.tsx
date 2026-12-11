import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { ErrorPage } from './error-page'

describe('ErrorPage', () => {
  test('says something went wrong and offers a retry and a way home', async () => {
    await renderWithRouter(<ErrorPage onRetry={vi.fn()} />)

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Щось пішло не так' }),
    ).toBeVisible()
    expect(
      screen.getByText(
        'Сторінку не вдалося показати. Спробуйте ще раз або поверніться на головну.',
      ),
    ).toBeVisible()
    expect(screen.getByRole('link', { name: 'На головну' })).toHaveAttribute(
      'href',
      '/',
    )
  })

  test('calls onRetry from the retry button', async () => {
    const onRetry = vi.fn()

    await renderWithRouter(<ErrorPage onRetry={onRetry} />)

    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(onRetry).toHaveBeenCalledOnce()
  })
})
