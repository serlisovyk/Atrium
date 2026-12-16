import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { SOCKET_EVENT } from '@atrium/shared'
import { countRequests } from '@shared/testing/count-requests'
import { fakeSocket } from '@shared/testing/fake-socket'
import { holdRequests } from '@shared/testing/hold-requests'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { buildNotification, stubNotificationsApi } from '../../testing'
import { NotificationBell } from './notification-bell'

const READ_AT = '2026-12-16T12:30:00.000Z'

const NOTIFICATIONS_PATH = '/api/v1/notifications'

const COUNT_PATH = '/api/v1/notifications/unread-count'

function buildMany(total: number, firstPosition = 1) {
  return Array.from({ length: total }, (_value, index) => {
    return buildNotification(firstPosition + index)
  })
}

async function openPopover(name: string | RegExp = /^Сповіщення/) {
  const bell = await screen.findByRole('button', { name })

  fireEvent.click(bell)

  return { bell, panel: screen.getByRole('region', { name: 'Сповіщення' }) }
}

describe('NotificationBell', () => {
  describe('the counter', () => {
    test('shows the number of unread notifications on the badge and in the name', async () => {
      stubNotificationsApi([
        buildNotification(1),
        buildNotification(2),
        buildNotification(3, { readAt: READ_AT }),
      ])

      await renderWithRouter(<NotificationBell />)

      const bell = await screen.findByRole('button', {
        name: 'Сповіщення, 2 непрочитані',
      })

      expect(bell).toHaveTextContent('2')
    })

    test('shows no number while everything is read', async () => {
      stubNotificationsApi([buildNotification(1, { readAt: READ_AT })])

      await renderWithRouter(<NotificationBell />)

      const bell = await screen.findByRole('button', { name: 'Сповіщення' })

      expect(bell.textContent).toBe('')
    })

    test('shows the bare bell while the counter loads and when it fails', async () => {
      const api = stubNotificationsApi([buildNotification(1)])

      api.failCount(true)

      await renderWithRouter(<NotificationBell />)

      await waitFor(() => expect(countRequests(api.fetchMock, COUNT_PATH)).toBe(1))

      expect(screen.getByRole('button', { name: 'Сповіщення' }).textContent).toBe('')
    })

    test.each([
      [1, 'Сповіщення, 1 непрочитане'],
      [2, 'Сповіщення, 2 непрочитані'],
      [5, 'Сповіщення, 5 непрочитаних'],
      [21, 'Сповіщення, 21 непрочитане'],
    ])('names %i unread in the Ukrainian plural form', async (total, name) => {
      stubNotificationsApi(buildMany(total))

      await renderWithRouter(<NotificationBell />)

      expect(await screen.findByRole('button', { name })).toBeInTheDocument()
    })

    test('caps the badge at 99+ and keeps the real number in the name', async () => {
      stubNotificationsApi([buildNotification(1)], { unreadCount: 120 })

      await renderWithRouter(<NotificationBell />)

      const bell = await screen.findByRole('button', {
        name: 'Сповіщення, 120 непрочитаних',
      })

      expect(bell).toHaveTextContent('99+')
    })

    test('refreshes the counter when the server says a notification was created', async () => {
      const api = stubNotificationsApi([buildNotification(1)])

      await renderWithRouter(<NotificationBell />)

      await screen.findByRole('button', { name: 'Сповіщення, 1 непрочитане' })

      api.add(buildNotification(2))

      act(() => fakeSocket.serverConnects())
      act(() => {
        fakeSocket.serverEmits(SOCKET_EVENT.NOTIFICATION_CREATED, {
          id: buildNotification(2).id,
          type: 'task_assigned',
        })
      })

      expect(
        await screen.findByRole('button', { name: 'Сповіщення, 2 непрочитані' }),
      ).toBeInTheDocument()
    })

    test('ignores an event that is not a notification', async () => {
      const api = stubNotificationsApi([buildNotification(1)])

      await renderWithRouter(<NotificationBell />)

      await screen.findByRole('button', { name: 'Сповіщення, 1 непрочитане' })

      act(() => fakeSocket.serverConnects())
      act(() => {
        fakeSocket.serverEmits(SOCKET_EVENT.NOTIFICATION_CREATED, { id: 'x' })
      })

      expect(countRequests(api.fetchMock, COUNT_PATH)).toBe(1)
    })
  })

  describe('the popover', () => {
    test('is closed and holds no list until the bell is pressed', async () => {
      const api = stubNotificationsApi([buildNotification(1)])

      await renderWithRouter(<NotificationBell />)

      const bell = await screen.findByRole('button', { name: /^Сповіщення/ })

      expect(bell).toHaveAttribute('aria-expanded', 'false')
      expect(screen.queryByRole('list')).not.toBeInTheDocument()
      expect(countRequests(api.fetchMock, NOTIFICATIONS_PATH)).toBe(0)
    })

    test('opens on the bell and lists the notifications, the unread ones marked', async () => {
      stubNotificationsApi([
        buildNotification(1),
        buildNotification(2, { readAt: READ_AT, type: 'task_status_changed' }),
      ])

      await renderWithRouter(<NotificationBell />)

      const { bell, panel } = await openPopover()

      expect(bell).toHaveAttribute('aria-expanded', 'true')
      expect(bell).toHaveAttribute('aria-controls', panel.id)

      const rows = await within(panel).findAllByRole('link')

      expect(rows).toHaveLength(2)
      expect(rows[0]).toHaveTextContent('Непрочитане')
      expect(rows[0]).toHaveTextContent('Олена')
      expect(rows[0]).toHaveTextContent('Вас призначено на WEB-12 Fix the login')
      expect(rows[0]).toHaveTextContent('Website')
      expect(rows[1]).not.toHaveTextContent('Непрочитане')
      expect(rows[1]).toHaveTextContent('Змінено статус задачі WEB-12 Fix the login')
    })

    test('shows a collapsed notification with its event count', async () => {
      stubNotificationsApi([
        buildNotification(1, { type: 'task_assigned', data: { count: 3 } }),
      ])

      await renderWithRouter(<NotificationBell />)

      const { panel } = await openPopover()

      expect(await within(panel).findByRole('link')).toHaveTextContent(
        'Вас призначено на WEB-12 Fix the login (3 рази)',
      )
    })

    test('links a row to its task', async () => {
      stubNotificationsApi([buildNotification(1)])

      await renderWithRouter(<NotificationBell />)

      const { panel } = await openPopover()

      expect(await within(panel).findByRole('link')).toHaveAttribute(
        'href',
        '/workspaces/ada-lab/projects/WEB/tasks/12',
      )
    })

    test('links a notification without a task to its project, then its workspace', async () => {
      stubNotificationsApi([
        buildNotification(1, { task: null }),
        buildNotification(2, { task: null, project: null }),
      ])

      await renderWithRouter(<NotificationBell />)

      const { panel } = await openPopover()

      const rows = await within(panel).findAllByRole('link')

      expect(rows[0]).toHaveAttribute('href', '/workspaces/ada-lab/projects/WEB')
      expect(rows[1]).toHaveAttribute('href', '/workspaces/ada-lab')
    })

    test('shows a notification with no object left as a button that marks it read', async () => {
      const api = stubNotificationsApi([
        buildNotification(1, {
          task: null,
          project: null,
          workspace: null,
        }),
      ])

      await renderWithRouter(<NotificationBell />)

      const { panel } = await openPopover()

      fireEvent.click(await within(panel).findByRole('button', { name: /Олена/ }))

      await waitFor(() => expect(api.readIds).toEqual([buildNotification(1).id]))
    })

    test('marks the notification read, closes the popover and drops the counter on a click', async () => {
      const api = stubNotificationsApi([buildNotification(1), buildNotification(2)])

      await renderWithRouter(<NotificationBell />)

      const { panel } = await openPopover('Сповіщення, 2 непрочитані')

      const [first] = await within(panel).findAllByRole('link')

      fireEvent.click(first ?? panel)

      expect(panel).not.toHaveAttribute('data-popover-open')
      await waitFor(() => expect(api.readIds).toEqual([buildNotification(1).id]))
      expect(
        await screen.findByRole('button', { name: 'Сповіщення, 1 непрочитане' }),
      ).toBeInTheDocument()
    })

    test('does not call read again for a notification that is already read', async () => {
      const api = stubNotificationsApi([buildNotification(1, { readAt: READ_AT })])

      await renderWithRouter(<NotificationBell />)

      const { panel } = await openPopover()

      fireEvent.click(await within(panel).findByRole('link'))

      expect(api.readIds).toEqual([])
    })

    test('marks everything read with the button and hides it afterwards', async () => {
      const api = stubNotificationsApi([buildNotification(1), buildNotification(2)])

      await renderWithRouter(<NotificationBell />)

      const { panel } = await openPopover('Сповіщення, 2 непрочитані')

      await within(panel).findAllByRole('link')

      fireEvent.click(
        within(panel).getByRole('button', { name: 'Позначити все прочитаним' }),
      )

      expect(
        await screen.findByRole('button', { name: 'Сповіщення' }),
      ).toBeInTheDocument()
      expect(api.readAllRequests).toHaveLength(1)
      expect(
        within(panel).queryByRole('button', { name: 'Позначити все прочитаним' }),
      ).not.toBeInTheDocument()
      expect(within(panel).queryByText('Непрочитане')).not.toBeInTheDocument()
    })

    test('says so when marking everything read fails', async () => {
      const api = stubNotificationsApi([buildNotification(1)])

      api.failReadAll(true)

      await renderWithRouter(<NotificationBell />)

      const { panel } = await openPopover()

      await within(panel).findAllByRole('link')

      fireEvent.click(
        within(panel).getByRole('button', { name: 'Позначити все прочитаним' }),
      )

      expect(await within(panel).findByRole('alert')).toHaveTextContent(
        'Не вдалося позначити сповіщення',
      )
    })

    test('has no mark-all button when nothing is unread', async () => {
      stubNotificationsApi([buildNotification(1, { readAt: READ_AT })])

      await renderWithRouter(<NotificationBell />)

      const { panel } = await openPopover()

      await within(panel).findByRole('link')

      expect(
        within(panel).queryByRole('button', { name: 'Позначити все прочитаним' }),
      ).not.toBeInTheDocument()
    })

    test('loads the next page with the show more button, and only when there is one', async () => {
      stubNotificationsApi(buildMany(25))

      await renderWithRouter(<NotificationBell />)

      const { panel } = await openPopover()

      expect(await within(panel).findAllByRole('link')).toHaveLength(20)

      fireEvent.click(within(panel).getByRole('button', { name: 'Показати ще' }))

      await waitFor(() => {
        expect(within(panel).getAllByRole('link')).toHaveLength(25)
      })
      expect(
        within(panel).queryByRole('button', { name: 'Показати ще' }),
      ).not.toBeInTheDocument()
    })

    test('has no show more button on a short list', async () => {
      stubNotificationsApi(buildMany(3))

      await renderWithRouter(<NotificationBell />)

      const { panel } = await openPopover()

      await within(panel).findAllByRole('link')

      expect(
        within(panel).queryByRole('button', { name: 'Показати ще' }),
      ).not.toBeInTheDocument()
    })

    test('says there is nothing when the list is empty', async () => {
      stubNotificationsApi([])

      await renderWithRouter(<NotificationBell />)

      const { panel } = await openPopover()

      expect(await within(panel).findByText('Сповіщень немає')).toBeInTheDocument()
      expect(within(panel).queryByRole('list')).not.toBeInTheDocument()
    })

    test('shows a skeleton while the list loads', async () => {
      const api = stubNotificationsApi([buildNotification(1)])

      const release = holdRequests(api.fetchMock, NOTIFICATIONS_PATH)

      await renderWithRouter(<NotificationBell />)

      const { panel } = await openPopover()

      expect(
        await within(panel).findByRole('status', {
          name: 'Завантаження сповіщень',
        }),
      ).toBeInTheDocument()

      release()

      expect(await within(panel).findByRole('link')).toBeInTheDocument()
    })

    test('shows an error with a retry when the list fails', async () => {
      const api = stubNotificationsApi([buildNotification(1)])

      api.failList(true)

      await renderWithRouter(<NotificationBell />)

      const { panel } = await openPopover()

      expect(await within(panel).findByRole('alert')).toHaveTextContent(
        'Не вдалося завантажити сповіщення',
      )

      api.failList(false)
      fireEvent.click(
        within(panel).getByRole('button', { name: 'Спробувати ще раз' }),
      )

      expect(await within(panel).findByRole('link')).toBeInTheDocument()
    })

    test('closes on Escape and gives the focus back to the bell', async () => {
      stubNotificationsApi([buildNotification(1)])

      await renderWithRouter(<NotificationBell />)

      const { bell, panel } = await openPopover()

      const row = await within(panel).findByRole('link')

      row.focus()
      fireEvent.keyDown(row, { key: 'Escape' })

      expect(panel).not.toHaveAttribute('data-popover-open')
      expect(bell).toHaveFocus()
      expect(bell).toHaveAttribute('aria-expanded', 'false')
    })

    test('refreshes an open list when the server says a notification was created', async () => {
      const api = stubNotificationsApi([buildNotification(2)])

      await renderWithRouter(<NotificationBell />)

      const { panel } = await openPopover()

      expect(await within(panel).findAllByRole('link')).toHaveLength(1)

      api.add(buildNotification(1, { type: 'task_status_changed' }))

      act(() => fakeSocket.serverConnects())
      act(() => {
        fakeSocket.serverEmits(SOCKET_EVENT.NOTIFICATION_CREATED, {
          id: buildNotification(1).id,
          type: 'task_status_changed',
        })
      })

      await waitFor(() => {
        expect(within(panel).getAllByRole('link')).toHaveLength(2)
      })
    })
  })
})
