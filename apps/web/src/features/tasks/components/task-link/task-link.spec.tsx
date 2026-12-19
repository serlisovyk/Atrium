import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { countRequests } from '@shared/testing/count-requests'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { CONTACT_TASK, FOOTER_TASK, stubTasksApi } from '../../testing'

const PROJECT_URL = '/workspaces/ada-lab/projects/WEB'

const TASK_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/tasks/1'

const PREFETCH_PATHS = [`${TASK_PATH}/feed`, TASK_PATH, `${TASK_PATH}/time-entries`]

const PAST_DELAY = 300

const wait = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds))

async function renderBoard() {
  const { fetchMock, ...api } = stubTasksApi(WORKSPACE, [PROJECT], {
    tasks: [FOOTER_TASK, CONTACT_TASK],
  })

  const rendered = await renderRoute(PROJECT_URL)

  const link = await screen.findByRole('link', { name: 'Draw the footer' })

  await wait(PAST_DELAY)

  const requestsOf = (path: string) => countRequests(fetchMock, path)

  return { ...api, ...rendered, fetchMock, link, requestsOf }
}

describe('TaskLink prefetch', () => {
  beforeEach(() => stubMatchMedia(true))

  test('loads the feed, the task with its links and the time entries once after the delay', async () => {
    const { link, requestsOf } = await renderBoard()

    fireEvent.pointerEnter(link, { pointerType: 'mouse' })

    expect(PREFETCH_PATHS.map(requestsOf)).toEqual([0, 0, 0])

    await waitFor(() => expect(PREFETCH_PATHS.map(requestsOf)).toEqual([1, 1, 1]))

    fireEvent.pointerLeave(link, { pointerType: 'mouse' })
    fireEvent.pointerEnter(link, { pointerType: 'mouse' })

    await wait(PAST_DELAY)

    expect(PREFETCH_PATHS.map(requestsOf)).toEqual([1, 1, 1])
  })

  test('loads nothing when the pointer passes quicker than the delay', async () => {
    const { link, requestsOf } = await renderBoard()

    fireEvent.pointerEnter(link, { pointerType: 'mouse' })
    fireEvent.pointerLeave(link, { pointerType: 'mouse' })

    await wait(PAST_DELAY)

    expect(PREFETCH_PATHS.map(requestsOf)).toEqual([0, 0, 0])
  })

  test('loads nothing for a touch', async () => {
    const { link, requestsOf } = await renderBoard()

    fireEvent.pointerEnter(link, { pointerType: 'touch' })

    await wait(PAST_DELAY)

    expect(PREFETCH_PATHS.map(requestsOf)).toEqual([0, 0, 0])
  })

  test('opens the dialog without asking for the prefetched data again', async () => {
    const { link, requestsOf } = await renderBoard()

    fireEvent.pointerEnter(link, { pointerType: 'mouse' })

    await waitFor(() => expect(PREFETCH_PATHS.map(requestsOf)).toEqual([1, 1, 1]))

    fireEvent.click(link)

    await screen.findByRole('dialog', { name: 'WEB-1' })

    await wait(PAST_DELAY)

    expect(PREFETCH_PATHS.map(requestsOf)).toEqual([1, 1, 1])
  })
})
