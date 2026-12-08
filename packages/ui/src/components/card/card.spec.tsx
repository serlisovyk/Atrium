import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Card } from './card'

describe('Card', () => {
  test('is a region named by its title', () => {
    render(<Card title="Members">content</Card>)

    expect(screen.getByRole('region', { name: 'Members' })).toBeInTheDocument()
  })

  test('renders the title as a level 2 heading', () => {
    render(<Card title="Members">content</Card>)

    expect(
      screen.getByRole('heading', { level: 2, name: 'Members' }),
    ).toBeInTheDocument()
  })

  test('renders the children', () => {
    render(
      <Card title="Members">
        <p>Three people</p>
      </Card>,
    )

    expect(screen.getByText('Three people')).toBeInTheDocument()
  })

  test('renders the footer when given', () => {
    render(
      <Card title="Members" footer={<a href="/members">All members</a>}>
        content
      </Card>,
    )

    expect(screen.getByRole('link', { name: 'All members' })).toBeInTheDocument()
  })

  test('renders no footer row without a footer', () => {
    render(
      <Card title="Members">
        <p>content</p>
      </Card>,
    )

    expect(screen.getByRole('region').children).toHaveLength(2)
  })

  test('is separated from its column by a subtle border in both schemes', () => {
    const css = readFileSync(join(import.meta.dirname, 'card.module.css'), 'utf8')
    const rule = /^[.]card *{([^}]*)}/m.exec(css)?.[1]

    expect(rule).toMatch(
      /border: *var[(]--border-width[)] solid var[(]--color-border-subtle[)];/,
    )
  })
})
