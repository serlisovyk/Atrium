import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { ScrollTable } from './scroll-table'

describe('ScrollTable', () => {
  test('wraps the table in a focusable region named by the label', () => {
    render(
      <ScrollTable label="People">
        <tbody>
          <tr>
            <th scope="row">Ada</th>
            <td>3</td>
          </tr>
        </tbody>
      </ScrollTable>,
    )

    const region = screen.getByRole('region', { name: 'People' })

    expect(region).toHaveAttribute('tabindex', '0')
    expect(region).toContainElement(screen.getByRole('table', { name: 'People' }))
  })

  test('renders its children inside the table', () => {
    render(
      <ScrollTable label="People">
        <tbody>
          <tr>
            <th scope="row">Ada</th>
            <td>3</td>
          </tr>
        </tbody>
      </ScrollTable>,
    )

    expect(screen.getByRole('rowheader', { name: 'Ada' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: '3' })).toBeInTheDocument()
  })
})
