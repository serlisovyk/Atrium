import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import type { Sprint, WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { holdRequests } from '@shared/testing/hold-requests'
import { pickDate } from '@shared/testing/pick-date'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { PROJECT } from '@features/projects/testing'
import { ACTIVE_SPRINT, COMPLETED_SPRINT } from '@features/sprints/testing'
import { TASKS } from '@features/tasks/testing'
import { getLocalDate } from '@shared/utils/get-local-date'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  EMPTY_TIME_REPORT,
  SPRINT_TIME_REPORT,
  stubTimeReportApi,
} from '../../testing'
import { getDefaultPeriod } from '../../utils'

const TIME_URL = '/workspaces/ada-lab/projects/WEB?view=time'

const PROJECT_PATH = '/api/v1/workspaces/ada-lab/projects/WEB'

const SPRINT_REPORT_PATH = `${PROJECT_PATH}/sprints/${ACTIVE_SPRINT.id}/time-report`

const PERIOD_REPORT_PATH = `${PROJECT_PATH}/time-report`

const SPRINT_PROJECT = { ...PROJECT, sprintsEnabled: true }

const SPRINTS: readonly Sprint[] = [ACTIVE_SPRINT, COMPLETED_SPRINT]

interface RenderReportOptions {
  role?: WorkspaceRole
  url?: string
  hasSprints?: boolean
  sprints?: readonly Sprint[]
  isFailing?: boolean
}

async function renderReport(options: RenderReportOptions = {}) {
  const {
    role = 'owner',
    url = TIME_URL,
    hasSprints = true,
    sprints = SPRINTS,
    isFailing = false,
  } = options

  const project = hasSprints ? SPRINT_PROJECT : PROJECT

  const api = stubTimeReportApi({ ...WORKSPACE, role }, [project], {
    sprints,
    tasks: TASKS,
  })

  api.failReports(isFailing)

  const result = await renderRoute(url)

  await screen.findByRole('region', { name: 'Звіт про час' })

  return { ...api, ...result }
}

async function findTableOf(name: string) {
  return within(await screen.findByRole('table', { name }))
}

function requestsTo(
  fetchMock: ReturnType<typeof stubTimeReportApi>['fetchMock'],
  path: string,
) {
  return fetchMock.mock.calls
    .map(([request]) => new URL(request.url))
    .filter(({ pathname }) => pathname === path)
}

function cellsOf(row: HTMLElement) {
  return within(row)
    .getAllByRole('cell')
    .map((cell) => cell.textContent)
}

function daysFromToday(offset: number) {
  const day = new Date()

  day.setDate(day.getDate() + offset)

  return getLocalDate(day)
}

describe('TimeReport', () => {
  beforeEach(() => stubMatchMedia(true))

  describe('a sprint', () => {
    test('is reported by default with the time zone of the browser', async () => {
      const api = await renderReport()

      await screen.findByRole('table', { name: 'Час по людях' })

      const [sent] = requestsTo(api.fetchMock, SPRINT_REPORT_PATH)

      expect(sent?.searchParams.get('tz')).toBe(
        Intl.DateTimeFormat().resolvedOptions().timeZone,
      )
      expect(requestsTo(api.fetchMock, PERIOD_REPORT_PATH)).toHaveLength(0)
      expect(screen.getByRole('combobox', { name: 'Спринт' })).toHaveValue(
        ACTIVE_SPRINT.id,
      )
    })

    test('shows every member and the team total to an owner', async () => {
      await renderReport({ role: 'owner' })

      const people = await findTableOf('Час по людях')

      expect(people.getByRole('row', { name: /Ada/ })).toHaveTextContent('3г 30хв')
      expect(people.getByRole('row', { name: /Grace/ })).toHaveTextContent('2г')
      expect(people.getByRole('row', { name: /Команда/ })).toHaveTextContent(
        '5г 30хв',
      )
    })

    test('shows every member to an admin', async () => {
      await renderReport({ role: 'admin' })

      const people = await findTableOf('Час по людях')

      expect(people.getByRole('row', { name: /Grace/ })).toBeVisible()
      expect(people.getByRole('row', { name: /Ada/ })).toBeVisible()
    })

    test.each<WorkspaceRole>(['member', 'guest'])(
      'shows a %s only themselves and the team total',
      async (role) => {
        await renderReport({ role })

        const people = await findTableOf('Час по людях')

        expect(people.getByRole('row', { name: /Ada/ })).toHaveTextContent('3г 30хв')
        expect(people.queryByRole('row', { name: /Grace/ })).toBeNull()
        expect(people.getByRole('row', { name: /Команда/ })).toHaveTextContent(
          '5г 30хв',
        )
      },
    )

    test('counts the tasks of every member and of the team', async () => {
      await renderReport({ role: 'owner' })

      const people = await findTableOf('Час по людях')

      expect(people.getByRole('columnheader', { name: 'Задач' })).toBeVisible()
      expect(cellsOf(people.getByRole('row', { name: /Ada/ }))).toEqual([
        '3г 30хв',
        '2',
      ])
      expect(cellsOf(people.getByRole('row', { name: /Grace/ }))).toEqual([
        '2г',
        '1',
      ])
      expect(cellsOf(people.getByRole('row', { name: /Команда/ }))).toEqual([
        '5г 30хв',
        '2',
      ])
    })

    test.each<WorkspaceRole>(['member', 'guest'])(
      'counts only their own tasks for a %s, and the tasks of the team',
      async (role) => {
        await renderReport({ role })

        const people = await findTableOf('Час по людях')

        expect(cellsOf(people.getByRole('row', { name: /Ada/ }))).toEqual([
          '3г 30хв',
          '2',
        ])
        expect(people.queryByRole('row', { name: /Grace/ })).toBeNull()
        expect(cellsOf(people.getByRole('row', { name: /Команда/ }))).toEqual([
          '5г 30хв',
          '2',
        ])
      },
    )

    test('lists the tasks with estimate, time and difference', async () => {
      await renderReport()

      const tasks = await findTableOf('Час по задачах')

      const overrun = tasks.getByRole('row', { name: /Draw the footer/ })

      expect(overrun).toHaveTextContent(
        'WEB-1 Draw the footer4г4г 30хв+30хвПеревитрата',
      )
      expect(within(overrun).getByText('Перевитрата')).toBeInTheDocument()
      expect(tasks.getByRole('row', { name: /Build the menu/ })).toHaveTextContent(
        'Build the menu2г1г−1г',
      )
      expect(
        tasks.getByRole('row', { name: /Write the contact page/ }),
      ).toHaveTextContent('Write the contact page—Без оцінки0хв—Без оцінки')
      expect(tasks.getByRole('row', { name: /Разом/ })).toHaveTextContent(
        '6г5г 30хв',
      )
    })

    test('links a task over the report and keeps the address', async () => {
      await renderReport()

      const link = await screen.findByRole('link', { name: /Draw the footer/ })

      expect(link).toHaveAttribute(
        'href',
        expect.stringMatching(/\/tasks\/1\?.*view=time/),
      )
    })

    test('says nobody logged time and keeps the tasks of the sprint', async () => {
      const api = stubTimeReportApi(WORKSPACE, [SPRINT_PROJECT], {
        sprints: SPRINTS,
        tasks: TASKS,
        sprintReport: {
          ...EMPTY_TIME_REPORT,
          sprint: SPRINT_TIME_REPORT.sprint,
          tasks: SPRINT_TIME_REPORT.tasks,
        },
      })

      await renderRoute(TIME_URL)

      expect(await screen.findByText('Ще ніхто не записав час')).toBeVisible()
      expect(screen.queryByRole('table', { name: 'Час по людях' })).toBeNull()
      expect(screen.getByRole('table', { name: 'Час по задачах' })).toBeVisible()
      expect(api.fetchMock).toHaveBeenCalled()
    })
  })

  describe('a period', () => {
    test('is the last 30 days for a project without sprints', async () => {
      const api = await renderReport({ hasSprints: false })

      await screen.findByRole('table', { name: 'Час по людях' })

      const [sent] = requestsTo(api.fetchMock, PERIOD_REPORT_PATH)

      const { from, to } = getDefaultPeriod(getLocalDate(new Date()))

      expect(sent?.searchParams.get('from')).toBe(from)
      expect(sent?.searchParams.get('to')).toBe(to)
      expect(screen.queryByRole('combobox', { name: 'Спринт' })).toBeNull()
    })

    test('comes from the address and replaces the sprint', async () => {
      const api = await renderReport({
        url: `${TIME_URL}&from=2026-11-01&to=2026-11-30`,
      })

      await screen.findByRole('table', { name: 'Час по людях' })

      const [sent] = requestsTo(api.fetchMock, PERIOD_REPORT_PATH)

      expect(sent?.searchParams.get('from')).toBe('2026-11-01')
      expect(sent?.searchParams.get('to')).toBe('2026-11-30')
      expect(requestsTo(api.fetchMock, SPRINT_REPORT_PATH)).toHaveLength(0)
      expect(screen.getByRole('combobox', { name: 'Спринт' })).toHaveValue('none')
    })

    test('goes into the address with both days when a day is chosen', async () => {
      const api = await renderReport()

      await screen.findByRole('table', { name: 'Час по людях' })

      pickDate('З', 'Завтра')

      const tomorrow = daysFromToday(1)

      await waitFor(() => {
        expect(api.router.state.location.search).toEqual({
          view: 'time',
          from: tomorrow,
          to: tomorrow,
        })
      })

      await waitFor(() => {
        expect(requestsTo(api.fetchMock, PERIOD_REPORT_PATH)).toHaveLength(1)
      })
    })

    test('goes back to the default when a day is cleared', async () => {
      const api = await renderReport({
        url: `${TIME_URL}&from=2026-11-01&to=2026-11-30`,
      })

      await screen.findByRole('table', { name: 'Час по людях' })

      pickDate('По', 'Очистити')

      await waitFor(() => {
        expect(api.router.state.location.search).toEqual({ view: 'time' })
      })

      expect(await screen.findByRole('combobox', { name: 'Спринт' })).toHaveValue(
        ACTIVE_SPRINT.id,
      )
    })
  })

  describe('the sprint select', () => {
    test('offers no sprint and the sprints that have a report, newest first', async () => {
      await renderReport()

      const select = await screen.findByRole('combobox', { name: 'Спринт' })

      const options = within(select)
        .getAllByRole('option')
        .map(({ textContent }) => textContent)

      expect(options).toEqual([
        'Без спринту (період)',
        'Sprint 4 · завершений',
        'Sprint 3 · активний',
      ])
    })

    test('is missing when every sprint is still planned', async () => {
      const api = await renderReport({
        sprints: [{ ...ACTIVE_SPRINT, state: 'planned' }],
      })

      await screen.findByRole('table', { name: 'Час по людях' })

      expect(screen.queryByRole('combobox', { name: 'Спринт' })).toBeNull()
      expect(requestsTo(api.fetchMock, PERIOD_REPORT_PATH)).toHaveLength(1)
    })

    test('puts the chosen sprint into the address and drops the days', async () => {
      const api = await renderReport({
        url: `${TIME_URL}&from=2026-11-01&to=2026-11-30`,
      })

      await screen.findByRole('table', { name: 'Час по людях' })

      fireEvent.change(screen.getByRole('combobox', { name: 'Спринт' }), {
        target: { value: COMPLETED_SPRINT.id },
      })

      await waitFor(() => {
        expect(api.router.state.location.search).toEqual({
          view: 'time',
          sprint: COMPLETED_SPRINT.id,
        })
      })
    })

    test('turns a sprint into a period with the option without a sprint', async () => {
      const api = await renderReport()

      await screen.findByRole('table', { name: 'Час по людях' })

      fireEvent.change(screen.getByRole('combobox', { name: 'Спринт' }), {
        target: { value: 'none' },
      })

      await waitFor(() => {
        expect(api.router.state.location.search).toEqual({
          view: 'time',
          sprint: 'none',
        })
      })

      await waitFor(() => {
        expect(requestsTo(api.fetchMock, PERIOD_REPORT_PATH)).toHaveLength(1)
      })
    })
  })

  describe('the states', () => {
    test('shows the empty state for a period without time', async () => {
      const api = stubTimeReportApi(WORKSPACE, [PROJECT], {
        periodReport: EMPTY_TIME_REPORT,
      })

      await renderRoute(TIME_URL)

      expect(await screen.findByText('Ще ніхто не записав час')).toBeVisible()
      expect(screen.queryByRole('table')).toBeNull()
      expect(api.fetchMock).toHaveBeenCalled()
    })

    test('shows a skeleton while the report loads and keeps the controls', async () => {
      const api = stubTimeReportApi(WORKSPACE, [PROJECT])

      const release = holdRequests(api.fetchMock, PERIOD_REPORT_PATH)

      await renderRoute(TIME_URL)

      expect(
        await screen.findByLabelText('Завантаження звіту про час'),
      ).toBeVisible()
      expect(screen.getByRole('button', { name: /^З / })).toBeVisible()

      release()

      expect(
        await screen.findByRole('table', { name: 'Час по людях' }),
      ).toBeVisible()
    })

    test('shows an error with a retry', async () => {
      const api = await renderReport({ isFailing: true })

      expect(
        await screen.findByText('Не вдалося завантажити звіт про час'),
      ).toBeVisible()
      expect(screen.getByRole('combobox', { name: 'Спринт' })).toBeVisible()

      api.failReports(false)

      fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

      expect(
        await screen.findByRole('table', { name: 'Час по людях' }),
      ).toBeVisible()
    })

    test('is open for a guest', async () => {
      await renderReport({ role: 'guest' })

      expect(
        await screen.findByRole('table', { name: 'Час по задачах' }),
      ).toBeVisible()
    })
  })
})
