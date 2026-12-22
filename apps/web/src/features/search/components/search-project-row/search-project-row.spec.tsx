import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { ICON_URL } from '@features/workspaces/testing'
import { SEARCH_PROJECT } from '../../testing'
import { SearchProjectRow } from './search-project-row'

describe('SearchProjectRow', () => {
  test('shows the icon of the project instead of the folder', () => {
    render(
      <SearchProjectRow
        project={{ ...SEARCH_PROJECT, iconUrl: ICON_URL }}
        searchTerm=""
      />,
    )

    const picture = screen.getByRole('img', { hidden: true })

    expect(picture.querySelector('img')).toHaveAttribute('src', ICON_URL)
    expect(screen.getByText('WEB')).toBeInTheDocument()
  })

  test('keeps the folder without an icon', () => {
    render(<SearchProjectRow project={SEARCH_PROJECT} searchTerm="" />)

    expect(screen.queryByRole('img', { hidden: true })).not.toBeInTheDocument()
  })
})
