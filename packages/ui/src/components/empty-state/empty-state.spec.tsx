import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { EmptyState } from './empty-state'

describe('EmptyState', () => {
  test('renders the title as a level 2 heading', () => {
    render(<EmptyState title="Nothing here" />)

    expect(
      screen.getByRole('heading', { level: 2, name: 'Nothing here' }),
    ).toBeInTheDocument()
  })

  test('renders the description and the action when given', () => {
    render(
      <EmptyState
        title="Nothing here"
        description="Create the first task"
        action={<button type="button">Create</button>}
      />,
    )

    expect(screen.getByText('Create the first task')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create' })).toBeInTheDocument()
  })

  test('renders neither when absent', () => {
    render(<EmptyState title="Nothing here" />)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByRole('heading').parentElement?.children).toHaveLength(1)
  })

  test('shows the icon it is given', () => {
    render(<EmptyState title="x" icon={<svg data-testid="icon" />} />)

    expect(screen.getByTestId('icon')).toBeInTheDocument()
  })

  test('renders no icon wrapper without an icon', () => {
    const { container } = render(<EmptyState title="x" />)

    expect(container.querySelector('[aria-hidden]')).not.toBeInTheDocument()
  })
})
