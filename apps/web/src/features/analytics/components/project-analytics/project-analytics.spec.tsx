import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import type { ProjectAnalyticsResponse, WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { holdRequests } from '@shared/testing/hold-requests'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { PROJECT } from '@features/projects/testing'
import { ACTIVE_SPRINT } from '@features/sprints/testing'
import { TASKS } from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  ANALYTICS,
  EMPTY_ANALYTICS,
  NO_ACTIVE_SPRINT_ANALYTICS,
  NO_SPRINTS_ANALYTICS,
  stubAnalyticsApi,
} from '../../testing'

const ANALYTICS_URL = '/workspaces/ada-lab/projects/WEB/analytics'

const ANALYTICS_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/analytics'

const WORKLOAD_PATH = `${ANALYTICS_PATH}/workload`

const SPRINT_PROJECT = { ...PROJECT, sprintsEnabled: true }

interface RenderAnalyticsOptions {
  role?: WorkspaceRole
  url?: string
  analytics?: ProjectAnalyticsResponse
  isAnalyticsFailing?: boolean
  isWorkloadFailing?: boolean
}

async function renderAnalytics(options: RenderAnalyticsOptions = {}) {
  const {
    role = 'owner',
    url = ANALYTICS_URL,
    analytics = ANALYTICS,
    isAnalyticsFailing = false,
    isWorkloadFailing = false,
  } = options

  const api = stubAnalyticsApi({ ...WORKSPACE, role }, [SPRINT_PROJECT], {
    analytics,
    tasks: TASKS,
  })

  api.failAnalytics(isAnalyticsFailing)
  api.failWorkload(isWorkloadFailing)

  const result = await renderRoute(url)

  await screen.findByRole('heading', { level: 1, name: 'Аналітика' })

  return { ...api, ...result }
}

function requestsTo(
  fetchMock: ReturnType<typeof stubAnalyticsApi>['fetchMock'],
  path: string,
) {
  return fetchMock.mock.calls
    .map(([request]) => new URL(request.url))
    .filter(({ pathname }) => pathname === path)
}

async function findCard(name: string) {
  const term = await screen.findByText(name, { selector: 'dt' })

  if (!term.parentElement) throw new Error(`no card for ${name}`)

  return term.parentElement
}

describe('ProjectAnalytics', () => {
  beforeEach(() => stubMatchMedia(true))

  describe('the header', () => {
    test('links back to the project and names the page', async () => {
      await renderAnalytics()

      const back = screen.getByRole('link', { name: 'Website' })

      expect(back).toHaveAttribute('href', '/workspaces/ada-lab/projects/WEB')
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
        'Аналітика',
      )
    })
  })

  describe('the cards', () => {
    test('show the numbers of the response', async () => {
      await renderAnalytics()

      expect(await findCard('Відкриті задачі')).toHaveTextContent('15')
      expect(await findCard('Прострочені')).toHaveTextContent('3')
      expect(await findCard('Закрито цього тижня')).toHaveTextContent('3')
      expect(await findCard('Облікований час')).toHaveTextContent('20г 30хв')
    })

    test('show the average cycle time with the median and the task count', async () => {
      await renderAnalytics()

      const card = within(await findCard('Середній час циклу'))

      expect(card.getByText('48г')).toBeVisible()
      expect(card.getByText('Медіана 24г, задач: 6')).toBeVisible()
    })

    test('say so when no completed task has a cycle', async () => {
      const analytics: ProjectAnalyticsResponse = {
        analytics: {
          ...ANALYTICS.analytics,
          cycleTime: { tasks: 0, averageMinutes: null, medianMinutes: null },
        },
      }

      await renderAnalytics({ analytics })

      const card = within(await findCard('Середній час циклу'))

      expect(card.getByText('—')).toBeVisible()
      expect(card.getByText('Ще немає завершених задач з циклом')).toBeVisible()
    })
  })

  describe('the distribution', () => {
    test('lists the five categories with their counts, zeros included', async () => {
      await renderAnalytics()

      const list = await screen.findByRole('list', { name: 'Задачі за статусами' })

      const rows = within(list).getAllByRole('listitem')

      expect(rows.map(({ textContent }) => textContent)).toEqual([
        'Беклог4',
        'Не розпочато5',
        'У роботі6',
        'Виконано8',
        'Скасовано1',
      ])
    })

    test('lists the five priorities with their counts', async () => {
      await renderAnalytics()

      const list = await screen.findByRole('list', {
        name: 'Задачі за пріоритетами',
      })

      const rows = within(list).getAllByRole('listitem')

      expect(rows.map(({ textContent }) => textContent)).toEqual([
        'Без пріоритету10',
        'Низький4',
        'Середній5',
        'Високий3',
        'Терміновий2',
      ])
    })
  })

  describe('the throughput', () => {
    test('has a table of the weeks that matches the response', async () => {
      await renderAnalytics()

      const table = await screen.findByRole('table', {
        name: 'Закриті задачі по тижнях',
      })

      const rows = within(table).getAllByRole('row')

      expect(rows).toHaveLength(9)
      expect(rows[7]).toHaveTextContent('4')
      expect(rows[8]).toHaveTextContent('3')
    })
  })

  describe('the sprints', () => {
    test('show the velocity and the burndown of the active sprint', async () => {
      await renderAnalytics()

      expect(await screen.findByRole('heading', { name: 'Velocity' })).toBeVisible()
      expect(
        await screen.findByRole('heading', {
          level: 2,
          name: `Burndown: ${ACTIVE_SPRINT.name}`,
        }),
      ).toBeVisible()
      expect(
        await screen.findByRole('table', {
          name: `Burndown спринту ${ACTIVE_SPRINT.name}`,
        }),
      ).toBeInTheDocument()
    })

    test('show only the velocity without an active sprint', async () => {
      await renderAnalytics({ analytics: NO_ACTIVE_SPRINT_ANALYTICS })

      expect(await screen.findByRole('heading', { name: 'Velocity' })).toBeVisible()
      expect(screen.queryByRole('heading', { name: /^Burndown: / })).toBeNull()
    })

    test('are not shown when the project has no sprints', async () => {
      await renderAnalytics({ analytics: NO_SPRINTS_ANALYTICS })

      await findCard('Відкриті задачі')

      expect(screen.queryByRole('heading', { name: 'Velocity' })).toBeNull()
      expect(screen.queryByRole('heading', { name: /^Burndown/ })).toBeNull()
    })
  })

  describe('the workload by person', () => {
    test.each<WorkspaceRole>(['owner', 'admin'])(
      'is a table with a row per person and the unassigned for an %s',
      async (role) => {
        await renderAnalytics({ role })

        const table = await screen.findByRole('table', {
          name: 'Навантаження по людях',
        })

        const ada = within(table).getByRole('row', { name: /Ada/ })

        expect(ada).toHaveTextContent('Ada48г1510г')
        expect(within(table).getByRole('row', { name: /Grace/ })).toHaveTextContent(
          'Grace70хв2310г 30хв',
        )
        expect(
          within(table).getByRole('row', { name: /Видалений користувач/ }),
        ).toBeVisible()
        expect(
          within(table).getByRole('row', { name: /Без виконавця/ }),
        ).toHaveTextContent('Без виконавця31г01—')
      },
    )

    test.each<WorkspaceRole>(['member', 'guest'])(
      'is not shown to a %s and is not even requested',
      async (role) => {
        const api = await renderAnalytics({ role })

        await findCard('Відкриті задачі')

        expect(
          screen.queryByRole('table', { name: 'Навантаження по людях' }),
        ).toBeNull()
        expect(screen.queryByText('Навантаження по людях')).toBeNull()
        expect(requestsTo(api.fetchMock, WORKLOAD_PATH)).toHaveLength(0)
      },
    )

    test('fails on its own and the rest of the page stays', async () => {
      const api = await renderAnalytics({ isWorkloadFailing: true })

      expect(
        await screen.findByText('Не вдалося завантажити навантаження'),
      ).toBeVisible()
      expect(await findCard('Відкриті задачі')).toHaveTextContent('15')

      api.failWorkload(false)

      fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

      expect(
        await screen.findByRole('table', { name: 'Навантаження по людях' }),
      ).toBeVisible()
    })
  })

  describe('the period', () => {
    test('is 8 weeks by default and goes to the request with the time zone', async () => {
      const api = await renderAnalytics()

      await findCard('Відкриті задачі')

      const [sent] = requestsTo(api.fetchMock, ANALYTICS_PATH)

      expect(sent?.searchParams.get('weeks')).toBe('8')
      expect(sent?.searchParams.get('tz')).toBe(
        Intl.DateTimeFormat().resolvedOptions().timeZone,
      )
      expect(screen.getByRole('radio', { name: '8 тижнів' })).toBeChecked()
      expect(screen.getAllByRole('radio')).toHaveLength(3)
    })

    test('comes from the address and goes to both requests', async () => {
      const api = await renderAnalytics({ url: `${ANALYTICS_URL}?weeks=4` })

      await findCard('Відкриті задачі')
      await screen.findByRole('table', { name: 'Навантаження по людях' })

      const [analytics] = requestsTo(api.fetchMock, ANALYTICS_PATH)
      const [workload] = requestsTo(api.fetchMock, WORKLOAD_PATH)

      expect(analytics?.searchParams.get('weeks')).toBe('4')
      expect(workload?.searchParams.get('weeks')).toBe('4')
      expect(screen.getByRole('radio', { name: '4 тижні' })).toBeChecked()
    })

    test.each(['5', 'abc', '27'])('falls back to 8 for ?weeks=%s', async (weeks) => {
      const api = await renderAnalytics({ url: `${ANALYTICS_URL}?weeks=${weeks}` })

      await findCard('Відкриті задачі')

      const [sent] = requestsTo(api.fetchMock, ANALYTICS_PATH)

      expect(sent?.searchParams.get('weeks')).toBe('8')
      expect(screen.getByRole('radio', { name: '8 тижнів' })).toBeChecked()
    })

    test('goes into the address when chosen, and 8 weeks leaves it again', async () => {
      const api = await renderAnalytics()

      await findCard('Відкриті задачі')

      fireEvent.click(screen.getByRole('radio', { name: '26 тижнів' }))

      await waitFor(() => {
        expect(api.router.state.location.search).toEqual({ weeks: 26 })
      })
      await waitFor(() => {
        expect(
          requestsTo(api.fetchMock, ANALYTICS_PATH).map(({ searchParams }) => {
            return searchParams.get('weeks')
          }),
        ).toEqual(['8', '26'])
      })

      fireEvent.click(screen.getByRole('radio', { name: '8 тижнів' }))

      await waitFor(() => {
        expect(api.router.state.location.search).toEqual({})
      })
    })

    test('keeps the numbers on the screen while the new period loads', async () => {
      const api = await renderAnalytics()

      await findCard('Відкриті задачі')

      const release = holdRequests(api.fetchMock, ANALYTICS_PATH)

      fireEvent.click(screen.getByRole('radio', { name: '4 тижні' }))

      await waitFor(() => {
        expect(requestsTo(api.fetchMock, ANALYTICS_PATH)).toHaveLength(2)
      })

      expect(
        screen.queryByRole('status', { name: 'Завантаження аналітики' }),
      ).toBeNull()
      expect(await findCard('Відкриті задачі')).toHaveTextContent('15')

      release()
    })
  })

  describe('the states', () => {
    test('shows a skeleton while loading and keeps the period switch', async () => {
      const api = stubAnalyticsApi(WORKSPACE, [SPRINT_PROJECT])

      const release = holdRequests(api.fetchMock, ANALYTICS_PATH)

      await renderRoute(ANALYTICS_URL)

      expect(await screen.findByLabelText('Завантаження аналітики')).toBeVisible()
      expect(screen.getByRole('radiogroup', { name: 'Період' })).toBeVisible()

      release()

      expect(await findCard('Відкриті задачі')).toBeVisible()
    })

    test('says there are no tasks for an empty project', async () => {
      await renderAnalytics({ analytics: EMPTY_ANALYTICS })

      expect(await screen.findByText('Ще немає задач')).toBeVisible()
      expect(screen.queryByText('Відкриті задачі')).toBeNull()
      expect(
        screen.queryByRole('table', { name: 'Навантаження по людях' }),
      ).toBeNull()
      expect(screen.getByRole('radiogroup', { name: 'Період' })).toBeVisible()
    })

    test('shows the error with a retry that loads the page', async () => {
      const api = await renderAnalytics({ isAnalyticsFailing: true })

      expect(
        await screen.findByText('Не вдалося завантажити аналітику'),
      ).toBeVisible()
      expect(screen.getByRole('radiogroup', { name: 'Період' })).toBeVisible()

      api.failAnalytics(false)

      fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

      expect(await findCard('Відкриті задачі')).toHaveTextContent('15')
    })

    test('is open for a guest', async () => {
      await renderAnalytics({ role: 'guest' })

      expect(await findCard('Відкриті задачі')).toHaveTextContent('15')
    })
  })
})
