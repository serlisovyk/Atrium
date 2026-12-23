import { QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { createTestQueryClient } from '@shared/testing/create-test-query-client'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { PictureWorkspaceContext } from '../../contexts'
import { Markdown } from './markdown'

const FIRST_ID = '2a1d0c47-6b0e-4a1f-9d0b-0c8f6a1e0b02'
const SECOND_ID = '3b2e1d58-7c1f-4b2a-8e1c-1d9a7b2f1c03'
const LINKS_PATH = '/api/v1/workspaces/ada-lab/files/links'

function toLink(id: string) {
  return {
    id,
    url: `http://storage.test/atrium/${id}`,
    expiresAt: '2026-12-23T12:00:00.000Z',
  }
}

function stubLinks(...ids: string[]) {
  return stubFetchHandler(() => Response.json({ links: ids.map(toLink) }))
}

function renderText(source: string, slug: string | null = 'ada-lab') {
  const queryClient = createTestQueryClient()

  return render(
    <QueryClientProvider client={queryClient}>
      <PictureWorkspaceContext value={slug}>
        <Markdown>{source}</Markdown>
      </PictureWorkspaceContext>
    </QueryClientProvider>,
  )
}

async function readBodies(fetchMock: ReturnType<typeof stubFetchHandler>) {
  return Promise.all(fetchMock.mock.calls.map(([request]) => request.clone().json()))
}

describe('Markdown pictures', () => {
  afterEach(() => vi.restoreAllMocks())

  test('asks the links of all pictures of a text in one request', async () => {
    const fetchMock = stubLinks(FIRST_ID, SECOND_ID)

    renderText(
      `![one](atrium-file:${FIRST_ID})\n\n![two](atrium-file:${SECOND_ID}) ![again](atrium-file:${FIRST_ID})`,
    )

    const picture = await screen.findByRole('img', { name: 'two' })

    expect(picture).toHaveAttribute('src', toLink(SECOND_ID).url)
    expect(screen.getByRole('img', { name: 'one' })).toHaveAttribute(
      'src',
      toLink(FIRST_ID).url,
    )
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(new URL(fetchMock.mock.calls[0]?.[0].url ?? '').pathname).toBe(LINKS_PATH)
    expect(await readBodies(fetchMock)).toEqual([{ ids: [FIRST_ID, SECOND_ID] }])
  })

  test('splits more ids than one request takes', async () => {
    const ids = Array.from({ length: 101 }, (_, index) => {
      return `2a1d0c47-6b0e-4a1f-9d0b-${String(index).padStart(12, '0')}`
    })
    const fetchMock = stubLinks()

    renderText(ids.map((id) => `![p](atrium-file:${id})`).join(' '))

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
  })

  test('keeps a place while the link loads and while the picture loads', async () => {
    stubLinks(FIRST_ID)

    renderText(`![one](atrium-file:${FIRST_ID})`)

    expect(
      screen.getByRole('img', { name: 'Завантаження зображення' }),
    ).toBeInTheDocument()

    const picture = await screen.findByRole('img', { name: 'one' })

    expect(picture.closest('[data-loading]')).not.toBeNull()

    fireEvent.load(picture)

    expect(picture.closest('[data-loading]')).toBeNull()
  })

  test('says that a picture without a link is unavailable', async () => {
    stubLinks(FIRST_ID)

    renderText(`![one](atrium-file:${FIRST_ID}) ![gone](atrium-file:${SECOND_ID})`)

    expect(await screen.findByText('Зображення недоступне')).toBeVisible()
    expect(screen.getAllByRole('img')).toHaveLength(1)
  })

  test('says that a broken picture is unavailable', async () => {
    stubLinks(FIRST_ID)

    renderText(`![one](atrium-file:${FIRST_ID})`)

    fireEvent.error(await screen.findByRole('img', { name: 'one' }))

    expect(screen.getByText('Зображення недоступне')).toBeVisible()
  })

  test('says that pictures are unavailable when the request fails', async () => {
    stubFetchHandler(() => errorResponse(500, 'INTERNAL'))

    renderText(`![one](atrium-file:${FIRST_ID})`)

    expect(await screen.findByText('Зображення недоступне')).toBeVisible()
  })

  test('asks nothing outside a workspace or for a broken id', () => {
    const fetchMock = stubLinks()

    renderText(`![one](atrium-file:${FIRST_ID})`, null)
    renderText('![two](atrium-file:not-an-id)')

    expect(screen.getAllByText('Зображення недоступне')).toHaveLength(2)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test('shows a picture of another site as a link and does not load it', () => {
    const { container } = renderText('![Chart](https://example.com/chart.png)')

    expect(screen.getByRole('link', { name: 'Chart' })).toHaveAttribute(
      'href',
      'https://example.com/chart.png',
    )
    expect(container.querySelector('img')).toBeNull()
  })

  test('names a link to another picture by its address when it has no alt text', () => {
    renderText('![](https://example.com/chart.png)')

    expect(
      screen.getByRole('link', { name: 'https://example.com/chart.png' }),
    ).toBeVisible()
  })

  test.each(['data:image/png;base64,AAAA', 'atrium-upload:abc'])(
    'shows only the alt text of %s',
    (address) => {
      const { container } = renderText(`![Chart](${address})`)

      expect(screen.getByText('Chart')).toBeVisible()
      expect(container.querySelector('img, a')).toBeNull()
    },
  )

  test('does not put a link into a link', () => {
    const { container } = renderText(
      '[![Badge](https://example.com/badge.png)](https://example.com)',
    )

    expect(screen.getByRole('link', { name: 'Badge' })).toHaveAttribute(
      'href',
      'https://example.com',
    )
    expect(container.querySelectorAll('a')).toHaveLength(1)
  })

  test('leaves a link to a file as plain text', () => {
    const { container } = renderText(`[file](atrium-file:${FIRST_ID})`)

    expect(screen.getByText('file')).toBeVisible()
    expect(container.querySelector('a')).toBeNull()
  })
})
