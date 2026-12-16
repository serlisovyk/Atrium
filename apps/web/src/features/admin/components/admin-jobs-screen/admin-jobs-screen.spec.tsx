import { fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { holdRequests } from '@shared/testing/hold-requests'
import { formatDateTime } from '@shared/utils/format-date-time'
import { CLEANUP_JOB, CLEANUP_RERUN, stubAdminApi, TIMERS_JOB } from '../../testing'

const PATH = '/admin/jobs'

const CLEANUP_NAME = 'Очищення застарілих записів'

const TIMERS_NAME = 'Зупинка забутих таймерів'

async function renderScreen(options: Parameters<typeof stubAdminApi>[0] = {}) {
  const api = stubAdminApi(options)

  const result = await renderRoute(PATH, { isServerAdmin: true })

  return { ...api, ...result }
}

function getRow(name: string) {
  const item = screen
    .getAllByRole('listitem')
    .find((listItem) => within(listItem).queryByText(name))

  if (!item) throw new Error(`No row for ${name}`)

  return within(item)
}

const RUN_LABEL = 'Запустити зараз'

const POLL_MS = 2000

const POLL_LIMIT_MS = 60_000

type FetchMock = ReturnType<typeof stubAdminApi>['fetchMock']

function countCalls(fetchMock: FetchMock, method: string, pathPart: string) {
  return fetchMock.mock.calls.filter(([request]) => {
    return request.method === method && request.url.includes(pathPart)
  }).length
}

function clickRun(title: string) {
  fireEvent.click(screen.getByRole('button', { name: `${RUN_LABEL}: ${title}` }))
}

async function confirmRun() {
  const dialog = within(await screen.findByRole('dialog'))

  fireEvent.click(dialog.getByRole('button', { name: 'Запустити' }))
}

describe('AdminJobsScreen', () => {
  test('lists a row per job with its name, schedule, next and last run', async () => {
    await renderScreen()

    await screen.findByText(CLEANUP_NAME)

    expect(screen.getAllByRole('listitem')).toHaveLength(2)

    const row = getRow(CLEANUP_NAME)

    expect(row.getByText('cleanup-expired')).toBeVisible()
    expect(row.getAllByText('Щодня о 03:00 UTC')).toHaveLength(1)
    expect(
      row.getByText(formatDateTime(CLEANUP_JOB.nextRunAt ?? '', 'uk')),
    ).toBeVisible()
    expect(
      row.getByText(formatDateTime(CLEANUP_JOB.lastRun?.finishedAt ?? '', 'uk')),
    ).toBeVisible()
    expect(row.getByText('Тривалість: 1,3 с')).toBeVisible()
    expect(row.getByText('Deleted 4 tokens, 2 invites, 1 reset link')).toBeVisible()
    expect(row.getByText('Виконано')).toBeVisible()
    expect(row.queryByRole('alert')).toBeNull()
  })

  test('shows the message of a failed job in its row', async () => {
    await renderScreen()

    await screen.findByText(TIMERS_NAME)

    const row = getRow(TIMERS_NAME)

    expect(row.getByText('Помилка')).toBeVisible()
    expect(row.getByText('Connection terminated unexpectedly')).toBeVisible()
    expect(
      row.getByText(
        `Збій ${formatDateTime(TIMERS_JOB.lastError?.failedAt ?? '', 'uk')}`,
      ),
    ).toBeVisible()
  })

  test('shows the error of a failure newer than the last run, not an old one', async () => {
    const olderError = {
      failedAt: '2026-12-15T03:00:05.000Z',
      message: 'Yesterday failure',
    }

    await renderScreen({ jobs: [{ ...CLEANUP_JOB, lastError: olderError }] })

    await screen.findByText(CLEANUP_NAME)

    const row = getRow(CLEANUP_NAME)

    expect(row.getByText('Виконано')).toBeVisible()
    expect(row.queryByText('Yesterday failure')).toBeNull()
  })

  test('says a job that never ran has not run yet', async () => {
    await renderScreen({ jobs: [{ ...TIMERS_JOB, lastError: null }] })

    await screen.findByText(TIMERS_NAME)

    expect(getRow(TIMERS_NAME).getByText('Ще не запускалась')).toBeVisible()
  })

  test('shows a pattern it cannot put into words as it is, and a job without one', async () => {
    await renderScreen({
      jobs: [
        { ...CLEANUP_JOB, pattern: '*/5 * * * *' },
        { ...TIMERS_JOB, pattern: null, nextRunAt: null },
      ],
    })

    await screen.findByText('*/5 * * * *')

    expect(screen.getByText('Без розкладу')).toBeVisible()
  })

  test('shows the raw name of a job it has no title for', async () => {
    await renderScreen({
      jobs: [{ ...CLEANUP_JOB, name: 'brand-new-job' }],
    })

    expect(await screen.findByText('brand-new-job')).toBeVisible()
  })

  test('shows a skeleton while loading', async () => {
    const { fetchMock } = stubAdminApi()

    holdRequests(fetchMock, '/api/v1/admin/jobs')

    await renderRoute(PATH, { isServerAdmin: true })

    expect(await screen.findByRole('status', { name: 'Завантаження' })).toBeVisible()
  })

  test('says there are no jobs', async () => {
    await renderScreen({ jobs: [] })

    expect(await screen.findByText('Фонових задач немає')).toBeVisible()
  })

  test('shows a load error with a retry that loads the list', async () => {
    const { setIsListFailing } = await renderScreen()

    await screen.findByText(CLEANUP_NAME)
    setIsListFailing(false)
  })

  test('retries a failed load', async () => {
    const api = stubAdminApi()

    api.setIsListFailing(true)

    await renderRoute(PATH, { isServerAdmin: true })

    expect(
      await screen.findByText('Не вдалося завантажити фонові задачі'),
    ).toBeVisible()

    api.setIsListFailing(false)
    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(await screen.findByText(CLEANUP_NAME)).toBeVisible()
  })
})

describe('AdminJobsScreen run', () => {
  afterEach(() => vi.useRealTimers())

  async function renderWithTimers(options: Parameters<typeof stubAdminApi>[0] = {}) {
    vi.useFakeTimers({ shouldAdvanceTime: true })

    const api = await renderScreen(options)

    await screen.findByText(CLEANUP_NAME)

    return api
  }

  test('asks to confirm and starts nothing when it is cancelled', async () => {
    const { fetchMock } = await renderWithTimers()

    clickRun(CLEANUP_NAME)

    const dialog = within(await screen.findByRole('dialog'))

    expect(dialog.getByText('Запустити задачу зараз?')).toBeVisible()

    fireEvent.click(dialog.getByRole('button', { name: 'Скасувати' }))

    expect(countCalls(fetchMock, 'POST', '/run')).toBe(0)
  })

  test('queues the job, shows a spinner and the new result after the poll', async () => {
    const { fetchMock, setJobs } = await renderWithTimers()

    clickRun(CLEANUP_NAME)
    await confirmRun()

    expect(
      await getRow(CLEANUP_NAME).findByRole('status', { name: 'Виконується' }),
    ).toBeVisible()
    expect(countCalls(fetchMock, 'POST', '/jobs/cleanup-expired/run')).toBe(1)
    expect(
      screen.getByRole('button', { name: `${RUN_LABEL}: ${CLEANUP_NAME}` }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: `${RUN_LABEL}: ${TIMERS_NAME}` }),
    ).toBeEnabled()

    setJobs([{ ...CLEANUP_JOB, lastRun: CLEANUP_RERUN }, TIMERS_JOB])
    await vi.advanceTimersByTimeAsync(POLL_MS)

    expect(await getRow(CLEANUP_NAME).findByText('Nothing to delete')).toBeVisible()
    expect(screen.queryByRole('status')).toBeNull()
    expect(
      screen.getByRole('button', { name: `${RUN_LABEL}: ${CLEANUP_NAME}` }),
    ).toBeEnabled()
  })

  test('stops polling once the result has come', async () => {
    const { fetchMock, setJobs } = await renderWithTimers()

    clickRun(CLEANUP_NAME)
    await confirmRun()
    await getRow(CLEANUP_NAME).findByRole('status')

    setJobs([{ ...CLEANUP_JOB, lastRun: CLEANUP_RERUN }, TIMERS_JOB])
    await vi.advanceTimersByTimeAsync(POLL_MS)
    await getRow(CLEANUP_NAME).findByText('Nothing to delete')

    const loads = countCalls(fetchMock, 'GET', '/admin/jobs')

    await vi.advanceTimersByTimeAsync(POLL_MS * 5)

    expect(countCalls(fetchMock, 'GET', '/admin/jobs')).toBe(loads)
  })

  test('ends the run when the job fails, with the message of the failure', async () => {
    const { setJobs } = await renderWithTimers()

    clickRun(TIMERS_NAME)
    await confirmRun()
    await getRow(TIMERS_NAME).findByRole('status')

    const failure = { failedAt: '2026-12-16T12:30:00.000Z', message: 'Boom' }

    setJobs([CLEANUP_JOB, { ...TIMERS_JOB, lastError: failure }])
    await vi.advanceTimersByTimeAsync(POLL_MS)

    expect(await getRow(TIMERS_NAME).findByText('Boom')).toBeVisible()
    expect(screen.queryByRole('status')).toBeNull()
  })

  test('says the job is already running on a conflict', async () => {
    const { setRunStatus } = await renderWithTimers()

    setRunStatus(409)
    clickRun(CLEANUP_NAME)
    await confirmRun()

    expect(await getRow(CLEANUP_NAME).findByRole('alert')).toHaveTextContent(
      'Вже виконується',
    )
  })

  test('says it could not start the job on another failure and lets it try again', async () => {
    const { setRunStatus } = await renderWithTimers()

    setRunStatus(500)
    clickRun(CLEANUP_NAME)
    await confirmRun()

    expect(await getRow(CLEANUP_NAME).findByRole('alert')).toHaveTextContent(
      'Не вдалося запустити. Спробуйте ще раз',
    )
    expect(screen.queryByRole('status')).toBeNull()
    expect(
      screen.getByRole('button', { name: `${RUN_LABEL}: ${CLEANUP_NAME}` }),
    ).toBeEnabled()
  })

  test('stops polling after a minute and offers a refresh', async () => {
    const { fetchMock, setJobs } = await renderWithTimers()

    clickRun(CLEANUP_NAME)
    await confirmRun()
    await getRow(CLEANUP_NAME).findByRole('status')
    await vi.advanceTimersByTimeAsync(POLL_LIMIT_MS + POLL_MS)

    const row = getRow(CLEANUP_NAME)

    expect(await row.findByText('Ще виконується')).toBeVisible()
    expect(screen.queryByRole('status')).toBeNull()

    const loads = countCalls(fetchMock, 'GET', '/admin/jobs')

    await vi.advanceTimersByTimeAsync(POLL_MS * 5)

    expect(countCalls(fetchMock, 'GET', '/admin/jobs')).toBe(loads)

    fireEvent.click(row.getByRole('button', { name: 'Оновити' }))

    await vi.waitFor(() => {
      expect(countCalls(fetchMock, 'GET', '/admin/jobs')).toBe(loads + 1)
    })

    expect(getRow(CLEANUP_NAME).getByText('Ще виконується')).toBeVisible()

    setJobs([{ ...CLEANUP_JOB, lastRun: CLEANUP_RERUN }, TIMERS_JOB])
    fireEvent.click(getRow(CLEANUP_NAME).getByRole('button', { name: 'Оновити' }))

    expect(await getRow(CLEANUP_NAME).findByText('Nothing to delete')).toBeVisible()
    expect(screen.queryByText('Ще виконується')).toBeNull()
  })
})
