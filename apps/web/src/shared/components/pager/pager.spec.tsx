import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { Pager } from './pager'

describe('Pager', () => {
  test('shows nothing for a single page', () => {
    render(<Pager page={1} pageCount={1} onPageChange={vi.fn()} />)

    expect(screen.queryByRole('navigation')).toBeNull()
  })

  test('shows the page of the count between previous and next', () => {
    render(<Pager page={2} pageCount={3} onPageChange={vi.fn()} />)

    expect(screen.getByRole('navigation', { name: 'Сторінки' })).toBeVisible()
    expect(screen.getByText('Сторінка 2 з 3')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Назад' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Далі' })).toBeEnabled()
  })

  test('asks for the previous and the next page', () => {
    const onPageChange = vi.fn()

    render(<Pager page={2} pageCount={3} onPageChange={onPageChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'Назад' }))
    fireEvent.click(screen.getByRole('button', { name: 'Далі' }))

    expect(onPageChange).toHaveBeenNthCalledWith(1, 1)
    expect(onPageChange).toHaveBeenNthCalledWith(2, 3)
  })

  test('disables previous on the first page and next on the last', () => {
    const { rerender } = render(
      <Pager page={1} pageCount={2} onPageChange={vi.fn()} />,
    )

    expect(screen.getByRole('button', { name: 'Назад' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Далі' })).toBeEnabled()

    rerender(<Pager page={2} pageCount={2} onPageChange={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Назад' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Далі' })).toBeDisabled()
  })
})
