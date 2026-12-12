import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { SOCKET_EVENT, type Timer } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { countRequests } from '@shared/testing/count-requests'
import { fakeSocket } from '@shared/testing/fake-socket'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { FOOTER_TASK, TASKS, createTimer, stubTasksApi } from '../../testing'

const PROJECT_URL = '/workspaces/ada-lab/projects/WEB'

const TASK_PATH = `${PROJECT_URL}/tasks/1`

const TIMER_PATH = '/api/v1/timer'

async function renderChip(timer: Timer | null = createTimer(FOOTER_TASK)) {
  const api = stubTasksApi(WORKSPACE, [PROJECT], { tasks: TASKS })

  api.setTimer(timer)

  const result = await renderRoute(PROJECT_URL)

  const [banner = document.body] = screen.getAllByRole('banner')

  const header = within(banner)

  return { ...api, ...result, header }
}

describe('TimerChip', () => {
  beforeEach(() => stubMatchMedia(true))

  test('shows nothing while no timer runs', async () => {
    const { fetchMock, header } = await renderChip(null)

    await waitFor(() => expect(countRequests(fetchMock, TIMER_PATH)).toBe(1))

    expect(header.queryByRole('link', { name: /Таймер/ })).not.toBeInTheDocument()
    expect(header.queryByRole('button', { name: 'Стоп' })).not.toBeInTheDocument()
  })

  test('shows the running timer: the task key, the time and a stop button', async () => {
    const { header } = await renderChip()

    const link = await header.findByRole('link', { name: 'Таймер на WEB-1' })

    expect(link).toHaveAttribute('href', TASK_PATH)
    expect(link).toHaveAttribute('title', 'WEB-1 · Draw the footer')
    expect(within(link).getByText('WEB-1')).toBeInTheDocument()
    expect(within(link).getByText(/^25:0\d$/)).toBeInTheDocument()
    expect(header.getByRole('button', { name: 'Стоп' })).toBeEnabled()
  })

  test('saves the time on stop and tells where it went, with a link to the task', async () => {
    const { router, header } = await renderChip()

    fireEvent.click(await header.findByRole('button', { name: 'Стоп' }))

    expect(await screen.findByText('Записано 25хв у WEB-1')).toBeInTheDocument()
    await waitFor(() => {
      expect(
        header.queryByRole('link', { name: 'Таймер на WEB-1' }),
      ).not.toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('link', { name: 'Відкрити' }))

    await waitFor(() => expect(router.state.location.pathname).toBe(TASK_PATH))
  })

  test('says nothing was saved for a timer under a minute', async () => {
    const { header } = await renderChip(createTimer(FOOTER_TASK, 0))

    fireEvent.click(await header.findByRole('button', { name: 'Стоп' }))

    expect(await screen.findByText('Менше хвилини, не записано')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Відкрити' })).not.toBeInTheDocument()
    await waitFor(() => {
      expect(header.queryByRole('button', { name: 'Стоп' })).not.toBeInTheDocument()
    })
  })

  test('keeps the chip and tells the stop failed', async () => {
    const { header, failTimer } = await renderChip()

    const stop = await header.findByRole('button', { name: 'Стоп' })

    failTimer(true)
    fireEvent.click(stop)

    expect(await screen.findByText('Не вдалося зупинити таймер')).toBeInTheDocument()
    expect(header.getByRole('button', { name: 'Стоп' })).toBeEnabled()
  })

  test('appears and disappears with the events of another tab', async () => {
    const timer = createTimer(FOOTER_TASK)

    const { fetchMock, header, setTimer } = await renderChip(null)

    await waitFor(() => expect(countRequests(fetchMock, TIMER_PATH)).toBe(1))

    setTimer(timer)
    act(() => fakeSocket.serverEmits(SOCKET_EVENT.TIMER_STARTED, { timer }))

    expect(
      await header.findByRole('link', { name: 'Таймер на WEB-1' }),
    ).toBeInTheDocument()

    setTimer(null)
    act(() =>
      fakeSocket.serverEmits(SOCKET_EVENT.TIMER_STOPPED, {
        taskId: FOOTER_TASK.id,
        entry: null,
      }),
    )

    await waitFor(() => {
      expect(
        header.queryByRole('link', { name: 'Таймер на WEB-1' }),
      ).not.toBeInTheDocument()
    })
  })
})
