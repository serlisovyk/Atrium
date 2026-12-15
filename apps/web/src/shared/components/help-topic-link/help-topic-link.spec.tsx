import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { HELP_SECTION_ID } from '@shared/constants'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { HelpTopicLink } from './help-topic-link'

describe('HelpTopicLink', () => {
  test('is a link to the help section it names', async () => {
    await renderWithRouter(
      <HelpTopicLink section={HELP_SECTION_ID.BOARD}>
        What is the board?
      </HelpTopicLink>,
    )

    expect(screen.getByRole('link', { name: 'What is the board?' })).toHaveAttribute(
      'href',
      '/help/board',
    )
  })

  test('tells when the link is clicked', async () => {
    const onClick = vi.fn()

    await renderWithRouter(
      <HelpTopicLink section={HELP_SECTION_ID.BOARD} onClick={onClick}>
        What is the board?
      </HelpTopicLink>,
    )

    fireEvent.click(screen.getByRole('link', { name: 'What is the board?' }))

    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
