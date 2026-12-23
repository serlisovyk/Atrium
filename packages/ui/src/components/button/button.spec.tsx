import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { Button } from './button'

describe('Button', () => {
  test('renders a button of type button by default', () => {
    render(<Button>Save</Button>)

    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute(
      'type',
      'button',
    )
  })

  test('marks a destructive action with its variant', () => {
    render(<Button variant="danger">Delete</Button>)

    expect(screen.getByRole('button', { name: 'Delete' })).toHaveAttribute(
      'data-variant',
      'danger',
    )
  })

  test('calls onClick', () => {
    const onClick = vi.fn()

    render(<Button onClick={onClick}>Save</Button>)
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(onClick).toHaveBeenCalledOnce()
  })

  test('does not call onClick when disabled', () => {
    const onClick = vi.fn()

    render(
      <Button disabled onClick={onClick}>
        Save
      </Button>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(onClick).not.toHaveBeenCalled()
  })

  test('marks its variant', () => {
    render(<Button variant="primary">Save</Button>)

    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute(
      'data-variant',
      'primary',
    )
  })

  test('renders a link with its variant and no type when given an href', () => {
    render(
      <Button href="/login" variant="primary">
        Log in
      </Button>,
    )

    const link = screen.getByRole('link', { name: 'Log in' })

    expect(link).toHaveAttribute('href', '/login')
    expect(link).toHaveAttribute('data-variant', 'primary')
    expect(link).not.toHaveAttribute('type')
  })

  test('renders no link without an href', () => {
    render(<Button>Save</Button>)

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})
