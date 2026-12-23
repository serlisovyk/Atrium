import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import type { TaskAttachment } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  DOCUMENT_ATTACHMENT,
  PICTURE_ATTACHMENT,
  SECOND_PICTURE_ATTACHMENT,
  TASKS,
  stubTasksApi,
} from '../../testing'
import './task-attachments'

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

const ALL = [PICTURE_ATTACHMENT, DOCUMENT_ATTACHMENT, SECOND_PICTURE_ATTACHMENT]

async function openViewer(attachments: readonly TaskAttachment[] = ALL) {
  const api = stubTasksApi(WORKSPACE, [PROJECT], {
    tasks: TASKS,
    attachments: { 'WEB-1': attachments },
  })

  await renderRoute(TASK_URL)

  const opener = await screen.findByRole('button', {
    name: 'Переглянути screenshot.png',
  })

  opener.focus()
  fireEvent.click(opener)

  const viewer = screen.getByRole('dialog', { name: 'screenshot.png' })

  return { ...api, opener, viewer }
}

function countListRequests(fetchMock: ReturnType<typeof stubTasksApi>['fetchMock']) {
  return fetchMock.mock.calls.filter(([{ method, url }]) => {
    return method === 'GET' && url.endsWith('/attachments')
  }).length
}

function shownImage() {
  const viewer = screen.getAllByRole('dialog').at(-1)

  if (!viewer) throw new Error('No viewer')

  return within(viewer).getByRole('img')
}

beforeEach(() => stubMatchMedia(true))

describe('The viewer of pictures', () => {
  test('shows the picture large with its name, place and original', async () => {
    const { viewer } = await openViewer()

    expect(shownImage()).toHaveAttribute('src', PICTURE_ATTACHMENT.url)
    expect(shownImage()).toHaveAccessibleName('screenshot.png')
    expect(within(viewer).getByText('1 з 2')).toBeVisible()
    expect(
      within(viewer).getByRole('link', { name: 'Відкрити оригінал' }),
    ).toHaveAttribute('href', PICTURE_ATTACHMENT.url)
  })

  test('walks the pictures with the buttons, round the ends', async () => {
    const { viewer } = await openViewer()

    fireEvent.click(
      within(viewer).getByRole('button', { name: 'Наступна картинка' }),
    )

    expect(shownImage()).toHaveAttribute('src', SECOND_PICTURE_ATTACHMENT.url)
    expect(screen.getByRole('dialog', { name: 'diagram.png' })).toBeVisible()
    expect(screen.getByText('2 з 2')).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Наступна картинка' }))

    expect(shownImage()).toHaveAttribute('src', PICTURE_ATTACHMENT.url)

    fireEvent.click(screen.getByRole('button', { name: 'Попередня картинка' }))

    expect(shownImage()).toHaveAttribute('src', SECOND_PICTURE_ATTACHMENT.url)
  })

  test('walks the pictures with the arrow keys', async () => {
    const { viewer } = await openViewer()

    fireEvent.keyDown(viewer, { key: 'ArrowRight' })

    expect(shownImage()).toHaveAttribute('src', SECOND_PICTURE_ATTACHMENT.url)

    fireEvent.keyDown(viewer, { key: 'ArrowLeft' })

    expect(shownImage()).toHaveAttribute('src', PICTURE_ATTACHMENT.url)
  })

  test('has no arrows for the only picture', async () => {
    const { viewer } = await openViewer([PICTURE_ATTACHMENT])

    expect(
      within(viewer).queryByRole('button', { name: 'Наступна картинка' }),
    ).not.toBeInTheDocument()
  })

  test('closes alone on Escape and gives the focus back', async () => {
    const { viewer, opener } = await openViewer()

    fireEvent.keyDown(viewer, { key: 'ArrowRight' })
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'diagram.png' }), {
      key: 'Escape',
    })

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'diagram.png' })).toBeNull()
    })
    expect(screen.getByRole('dialog', { name: 'WEB-1' })).toBeVisible()
    expect(opener).toHaveFocus()
  })

  test('fetches an expired link again instead of a broken picture', async () => {
    const { setAttachments, viewer } = await openViewer()

    const url = 'https://s3.test/screenshot.webp?fresh'

    setAttachments('WEB-1', [{ ...PICTURE_ATTACHMENT, url }])
    fireEvent.error(shownImage())

    expect(within(viewer).queryByRole('img')).not.toBeInTheDocument()
    await waitFor(() => expect(shownImage()).toHaveAttribute('src', url))
  })

  test('says a picture cannot be shown when its link stays the same', async () => {
    const { fetchMock, viewer } = await openViewer()

    const requests = countListRequests(fetchMock)

    fireEvent.error(shownImage())

    expect(await within(viewer).findByRole('alert')).toHaveTextContent(
      'Не вдалося показати картинку',
    )
    expect(within(viewer).queryByRole('img')).not.toBeInTheDocument()
    expect(within(viewer).queryByRole('status')).not.toBeInTheDocument()
    expect(countListRequests(fetchMock)).toBe(requests + 1)
  })

  test('tries the picture again on retry, the link unchanged', async () => {
    const { fetchMock, viewer } = await openViewer()

    fireEvent.error(shownImage())

    const retry = await within(viewer).findByRole('button', {
      name: 'Спробувати ще раз',
    })
    const requests = countListRequests(fetchMock)

    fireEvent.click(retry)

    await waitFor(() => {
      expect(shownImage()).toHaveAttribute('src', PICTURE_ATTACHMENT.url)
    })
    expect(countListRequests(fetchMock)).toBe(requests + 1)
    expect(within(viewer).queryByRole('alert')).not.toBeInTheDocument()
  })

  test('forgets the failure after a step to another picture and back', async () => {
    const { viewer } = await openViewer()

    fireEvent.error(shownImage())
    await within(viewer).findByRole('alert')

    fireEvent.keyDown(viewer, { key: 'ArrowRight' })

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    fireEvent.keyDown(screen.getByRole('dialog', { name: 'diagram.png' }), {
      key: 'ArrowLeft',
    })

    expect(shownImage()).toHaveAttribute('src', PICTURE_ATTACHMENT.url)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('shows a loading state until each picture has loaded', async () => {
    const { viewer } = await openViewer()

    const first = shownImage()
    const loading = { name: 'Завантаження картинки' }

    expect(within(viewer).getByRole('status', loading)).toBeInTheDocument()

    fireEvent.load(first)

    expect(within(viewer).queryByRole('status', loading)).not.toBeInTheDocument()

    fireEvent.keyDown(viewer, { key: 'ArrowRight' })

    expect(shownImage()).not.toBe(first)
    expect(screen.getByRole('status', loading)).toBeInTheDocument()
  })
})
