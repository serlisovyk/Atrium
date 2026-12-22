import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { ICON_URL } from '@features/workspaces/testing'
import { PROJECT } from '../../testing'
import { ProjectItem } from './project-item'

describe('ProjectItem', () => {
  test('shows the icon before the key and keeps the name of the link', async () => {
    await renderWithRouter(
      <ul>
        <ProjectItem
          slug="ada-lab"
          project={{ ...PROJECT, description: '', iconUrl: ICON_URL }}
        />
      </ul>,
    )

    const link = screen.getByRole('link', { name: 'WEB Website' })

    expect(link.querySelector('[role="img"] img')).toHaveAttribute('src', ICON_URL)
  })

  test('has no picture without an icon', async () => {
    await renderWithRouter(
      <ul>
        <ProjectItem slug="ada-lab" project={PROJECT} />
      </ul>,
    )

    expect(screen.queryByRole('img', { hidden: true })).not.toBeInTheDocument()
  })
})
