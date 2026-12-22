import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { ICON_URL } from '@features/workspaces/testing'
import { SearchTargetRow } from './search-target-row'

const TARGET = {
  id: 'ada-lab',
  kind: 'workspace' as const,
  name: 'Ada Lab',
  isArchived: false,
}

describe('SearchTargetRow', () => {
  test('shows the icon of the target instead of the icon of its kind', () => {
    render(
      <SearchTargetRow target={{ ...TARGET, iconUrl: ICON_URL }} searchTerm="" />,
    )

    const picture = screen.getByRole('img', { hidden: true })

    expect(picture.querySelector('img')).toHaveAttribute('src', ICON_URL)
  })

  test('keeps the icon of its kind without one', () => {
    render(<SearchTargetRow target={{ ...TARGET, iconUrl: null }} searchTerm="" />)

    expect(screen.queryByRole('img', { hidden: true })).not.toBeInTheDocument()
  })
})
