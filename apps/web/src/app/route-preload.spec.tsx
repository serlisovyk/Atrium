import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { MY_TASKS, stubMyTasksApi } from '@features/my-tasks/testing'
import { PROJECT } from '@features/projects/testing'
import { FOOTER_TASK, TASKS, stubTasksApi } from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { renderRoute } from './testing/render-route'

const OVERVIEW_URL = '/workspaces/ada-lab'

const PROJECT_PATH = '/api/v1/workspaces/ada-lab/projects/WEB'

const MY_TASKS_PATH = '/api/v1/workspaces/ada-lab/my-tasks'

const PAST_PRELOAD_DELAY = 300

const wait = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds))

function findNavigationLink(href: string) {
  return waitFor(() => {
    const link = screen
      .getAllByRole('link', { hidden: true })
      .find((candidate) => candidate.getAttribute('href') === href)

    if (!link) throw new Error(`No link to ${href}`)

    return link
  })
}

describe('route preload', () => {
  beforeEach(() => stubMatchMedia(true))

  test('loads the board of a project on hover, so the click asks for nothing more', async () => {
    const { fetchMock } = stubTasksApi(WORKSPACE, [PROJECT], { tasks: TASKS })

    await renderRoute(OVERVIEW_URL)

    const link = await findNavigationLink('/workspaces/ada-lab/projects/WEB')

    expect(countRequests(fetchMock, `${PROJECT_PATH}/board`)).toBe(0)

    fireEvent.mouseEnter(link)

    await waitFor(() =>
      expect(countRequests(fetchMock, `${PROJECT_PATH}/board`)).toBe(1),
    )

    fireEvent.click(link)

    expect(
      await screen.findByRole('link', { name: FOOTER_TASK.title }),
    ).toBeVisible()

    await wait(PAST_PRELOAD_DELAY)

    expect(countRequests(fetchMock, `${PROJECT_PATH}/board`)).toBe(1)
  })

  test('loads my tasks on hover, so the click asks for nothing more', async () => {
    const { fetchMock } = stubMyTasksApi(WORKSPACE, [PROJECT], {
      myTasks: MY_TASKS,
      tasks: TASKS,
    })

    await renderRoute(OVERVIEW_URL)

    const link = await findNavigationLink('/workspaces/ada-lab/my-tasks')

    expect(countRequests(fetchMock, MY_TASKS_PATH)).toBe(0)

    fireEvent.mouseEnter(link)

    await waitFor(() => expect(countRequests(fetchMock, MY_TASKS_PATH)).toBe(1))

    fireEvent.click(link)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Мої задачі' }),
    ).toBeVisible()

    await wait(PAST_PRELOAD_DELAY)

    expect(countRequests(fetchMock, MY_TASKS_PATH)).toBe(1)
  })
})
