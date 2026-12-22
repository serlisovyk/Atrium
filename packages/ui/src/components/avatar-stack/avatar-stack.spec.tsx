import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { AvatarStack } from './avatar-stack'

function makeUsers(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: `u${index}`,
    name: `Person ${index + 1}`,
  }))
}

function renderStack(count: number, limit?: number) {
  render(<AvatarStack users={makeUsers(count)} label="Now here" limit={limit} />)

  return screen.getByRole('group', { name: 'Now here' })
}

describe('AvatarStack', () => {
  test('renders nothing when nobody is in it', () => {
    const { container } = render(<AvatarStack users={[]} label="Now here" />)

    expect(container).toBeEmptyDOMElement()
  })

  test('shows the picture of a user who has one', () => {
    const users = [
      { id: 'u1', name: 'Ann', src: '/ann.webp' },
      { id: 'u2', name: 'Bob', src: null },
    ]

    render(<AvatarStack users={users} label="Now here" />)

    const ann = screen.getByRole('img', { name: 'Ann' })
    const bob = screen.getByRole('img', { name: 'Bob' })

    expect(ann.querySelector('img')).toHaveAttribute('src', '/ann.webp')
    expect(bob.querySelector('img')).toBeNull()
  })

  test('is a group named by the label', () => {
    expect(renderStack(2)).toBeInTheDocument()
  })

  test('shows every avatar, with the name in a tooltip, when they fit', () => {
    const stack = renderStack(3)

    expect(within(stack).getAllByRole('img')).toHaveLength(3)
    expect(screen.getByRole('img', { name: 'Person 2' })).toHaveTextContent('P2')
    expect(screen.getAllByRole('tooltip', { hidden: true })).toHaveLength(3)
    expect(screen.queryByText(/^\+\d+$/)).not.toBeInTheDocument()
  })

  test('shows 4 avatars by default and the rest as «+N» with their names', () => {
    const stack = renderStack(7)

    expect(within(stack).getAllByRole('img')).toHaveLength(4)

    expect(screen.getByText('+3')).toBeInTheDocument()

    const tooltip = screen.getAllByRole('tooltip', { hidden: true }).at(-1)

    expect(tooltip).toHaveTextContent('Person 5')
    expect(tooltip).toHaveTextContent('Person 6')
    expect(tooltip).toHaveTextContent('Person 7')
    expect(tooltip).not.toHaveTextContent('Person 4')
  })

  test('opens a tooltip below its avatar, so it covers no neighbour', async () => {
    renderStack(3)

    fireEvent.mouseEnter(screen.getByRole('img', { name: 'Person 1' }))

    const [tooltip] = screen.getAllByRole('tooltip', { hidden: true })

    await waitFor(() => expect(tooltip).toHaveAttribute('data-placement', 'bottom'))
  })

  test('takes the limit from the props', () => {
    const stack = renderStack(5, 2)

    expect(within(stack).getAllByRole('img')).toHaveLength(2)
    expect(screen.getByText('+3')).toBeInTheDocument()
  })

  test('one person over the limit is a «+1» chip', () => {
    const stack = renderStack(5, 4)

    expect(within(stack).getAllByRole('img')).toHaveLength(4)
    expect(screen.getByText('+1')).toBeInTheDocument()
  })
})
