import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { TaskFeedItem } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { countRequests } from '@shared/testing/count-requests'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { ADMIN_MEMBER, OWNER_MEMBER } from '@features/members/testing'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  CREATED_EVENT,
  FEED,
  FEED_ADA,
  LINK_ADDED_EVENT,
  LINK_REMOVED_EVENT,
  OWN_COMMENT,
  TASKS,
  stubTasksApi,
} from '../../testing'

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

const FEED_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/tasks/1/feed'

const NOW = '2026-12-09T12:00:00.000Z'

async function renderFeed(feed: readonly TaskFeedItem[] = FEED, hash = '') {
  const api = stubTasksApi(WORKSPACE, [PROJECT, ARCHIVED_PROJECT], {
    tasks: TASKS,
    feed,
  })

  const result = await renderRoute(`${TASK_URL}${hash}`)

  const dialog = within(await screen.findByRole('dialog'))

  const section = within(await dialog.findByRole('region', { name: 'Активність' }))

  return { ...api, ...result, dialog, section }
}

function manyComments(count: number): TaskFeedItem[] {
  return Array.from({ length: count }, (_value, index) => ({
    kind: 'comment',
    id: `e0000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
    createdAt: new Date(Date.parse(NOW) - (count - index) * 60_000).toISOString(),
    editedAt: null,
    author: FEED_ADA,
    body: `Note ${index}`,
  }))
}

describe('TaskFeed', () => {
  const scrollIntoView = vi.fn()

  beforeEach(() => {
    stubMatchMedia(true)
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(NOW))
    Element.prototype.scrollIntoView = scrollIntoView
  })

  afterEach(() => {
    vi.useRealTimers()
    scrollIntoView.mockReset()
  })

  test('lists the entries of the task, the oldest first', async () => {
    const { section } = await renderFeed()

    const list = within(await section.findByRole('list', { name: 'Записи задачі' }))

    const entries = list
      .getAllByRole('listitem')
      .map(({ textContent }) => textContent)

    expect(entries).toHaveLength(4)
    expect(entries[0]).toContain('створено задачу')
    expect(entries[1]).toContain('змінено статус: To do → In progress')
    expect(entries[2]).toContain('Looks good')
    expect(entries[3]).toContain('Please add a test')
  })

  test('shows a link event with a link to the other task', async () => {
    const { section } = await renderFeed([LINK_ADDED_EVENT])

    const entry = within(await section.findByRole('listitem'))

    expect(entry.getByText('додано зв’язок: заблоковано')).toBeVisible()
    expect(entry.getByRole('link', { name: 'WEB-3 Fix the menu' })).toHaveAttribute(
      'href',
      '/workspaces/ada-lab/projects/WEB/tasks/3',
    )
  })

  test('names a task the reader cannot see, without a link', async () => {
    const { section } = await renderFeed([LINK_REMOVED_EVENT])

    const entry = within(await section.findByRole('listitem'))

    expect(entry.getByText('прибрано зв’язок: пов’язана')).toBeVisible()
    expect(entry.getByText('задача без доступу')).toBeVisible()
    expect(entry.queryByRole('link')).toBeNull()
  })

  test('shows who did what and when, with the full date on hover', async () => {
    const { section } = await renderFeed()

    const event = (await section.findByText(/змінено статус/)).closest('li')

    if (!event) throw new Error('No event row')

    expect(within(event).getByText('Grace')).toBeVisible()

    const time = within(event).getByText('4 год тому')

    expect(time.tagName).toBe('TIME')
    expect(time).toHaveAttribute('datetime', '2026-12-09T08:00:00.000Z')
    expect(time).toHaveAttribute('title', expect.stringContaining('2026'))
  })

  test('renders a comment as markdown on a card with its author', async () => {
    const { section } = await renderFeed()

    const comment = (await section.findByText('good')).closest('li')

    if (!comment) throw new Error('No comment card')

    expect(within(comment).getByRole('img', { name: 'Ada' })).toBeVisible()
    expect(within(comment).getByText('good').tagName).toBe('STRONG')
    expect(within(comment).queryByText('змінено')).not.toBeInTheDocument()
  })

  test('shows the mentions of a comment by the current names, the own one marked', async () => {
    const mentioning = {
      ...OWN_COMMENT,
      body: `Ask @[old](user:${ADMIN_MEMBER.userId}), @[me](user:${OWNER_MEMBER.userId}) and @[gone](user:9c1d0c47-6b0e-4a1f-9d0b-0c8f6a1e0b99)`,
    }

    const { section } = await renderFeed([CREATED_EVENT, mentioning])

    expect(await section.findByText('@Grace')).not.toHaveAttribute('data-own')
    expect(section.getByText('@Ada')).toHaveAttribute('data-own', 'true')
    expect(section.getByText('@невідомий')).toBeVisible()
  })

  test('marks an edited comment', async () => {
    const edited = { ...OWN_COMMENT, editedAt: '2026-12-09T09:30:00.000Z' }

    const { section } = await renderFeed([CREATED_EVENT, edited])

    expect(await section.findByText('змінено')).toBeVisible()
  })

  test('names a deleted author and a deleted actor', async () => {
    const orphan = { ...OWN_COMMENT, author: null }

    const orphanEvent = { ...CREATED_EVENT, actor: null }

    const { section } = await renderFeed([orphanEvent, orphan])

    expect(await section.findAllByText('Видалений користувач')).toHaveLength(2)
  })

  test('shows the newest page and loads the earlier ones on demand', async () => {
    const { section, fetchMock } = await renderFeed(manyComments(35))

    expect(await section.findByText('Note 34')).toBeVisible()
    expect(section.queryByText('Note 4')).not.toBeInTheDocument()
    expect(section.getByText('Note 5')).toBeVisible()

    const entries = () => section.getAllByRole('listitem')

    expect(entries()).toHaveLength(30)

    fireEvent.click(section.getByRole('button', { name: 'Показати раніші' }))

    expect(await section.findByText('Note 4')).toBeVisible()
    expect(entries()).toHaveLength(35)
    expect(entries()[0]).toHaveTextContent('Note 0')
    expect(entries()[34]).toHaveTextContent('Note 34')
    expect(
      section.queryByRole('button', { name: 'Показати раніші' }),
    ).not.toBeInTheDocument()
    expect(countRequests(fetchMock, FEED_PATH)).toBe(2)
  })

  test('has no button for earlier entries when one page holds them all', async () => {
    const { section } = await renderFeed()

    await section.findByRole('list', { name: 'Записи задачі' })

    expect(
      section.queryByRole('button', { name: 'Показати раніші' }),
    ).not.toBeInTheDocument()
  })

  test('says so when the task has no entries', async () => {
    const { section } = await renderFeed([])

    expect(await section.findByText('Записів поки немає')).toBeVisible()
  })

  test('offers a retry when the feed fails to load', async () => {
    const api = stubTasksApi(WORKSPACE, [PROJECT, ARCHIVED_PROJECT], {
      tasks: TASKS,
      feed: FEED,
    })

    api.failFeed(true)

    await renderRoute(TASK_URL)

    const dialog = within(await screen.findByRole('dialog'))

    expect(
      await dialog.findByText('Не вдалося завантажити активність'),
    ).toBeVisible()

    api.failFeed(false)
    fireEvent.click(dialog.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(await dialog.findByText('створено задачу')).toBeVisible()
  })

  describe('a comment named by the address', () => {
    const OLDEST_ID = 'e0000000-0000-4000-8000-000000000000'

    function entryOf(comment: HTMLElement | null) {
      if (!comment) throw new Error('No comment card')

      return comment
    }

    test('is scrolled into view and marked', async () => {
      const { section } = await renderFeed(FEED, `#comment-${OWN_COMMENT.id}`)

      const comment = entryOf((await section.findByText('good')).closest('li'))

      await waitFor(() => expect(comment).toHaveAttribute('data-row-motion', 'new'))

      expect(comment).toHaveAttribute('id', `comment-${OWN_COMMENT.id}`)
      expect(scrollIntoView).toHaveBeenCalledTimes(1)
      expect(scrollIntoView.mock.contexts[0]).toBe(comment)
      expect(
        section.getByText('Please add a test').closest('li'),
      ).not.toHaveAttribute('data-row-motion')
    })

    test('is looked for on the earlier pages of the feed', async () => {
      const { section, fetchMock } = await renderFeed(
        manyComments(35),
        `#comment-${OLDEST_ID}`,
      )

      const comment = entryOf((await section.findByText('Note 0')).closest('li'))

      await waitFor(() => expect(comment).toHaveAttribute('data-row-motion', 'new'))

      expect(scrollIntoView.mock.contexts).toEqual([comment])
      expect(countRequests(fetchMock, FEED_PATH)).toBe(2)
    })

    test('stops looking when the feed ends without it', async () => {
      const { section, fetchMock } = await renderFeed(
        manyComments(35),
        '#comment-e0000000-0000-4000-8000-0000000000ff',
      )

      await section.findByText('Note 0')

      await waitFor(() => expect(countRequests(fetchMock, FEED_PATH)).toBe(2))

      expect(scrollIntoView).not.toHaveBeenCalled()
      expect(
        section.getAllByRole('listitem').filter((item) => item.dataset.rowMotion),
      ).toHaveLength(0)
    })

    test('asks nothing more and marks nothing for another hash', async () => {
      const { section, fetchMock } = await renderFeed(manyComments(35), '#details')

      await section.findByText('Note 34')

      expect(countRequests(fetchMock, FEED_PATH)).toBe(1)
      expect(scrollIntoView).not.toHaveBeenCalled()
    })
  })
})
