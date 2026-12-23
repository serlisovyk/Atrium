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

  test('shows the alt text of a picture of the description', async () => {
    const reference = 'atrium-file:2a1d0c47-6b0e-4a1f-9d0b-0c8f6a1e0b02'

    await renderWithRouter(
      <ul>
        <ProjectItem
          slug="ada-lab"
          project={{ ...PROJECT, description: `![Sketch](${reference})` }}
        />
      </ul>,
    )

    expect(screen.getByText('Sketch')).toBeVisible()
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
