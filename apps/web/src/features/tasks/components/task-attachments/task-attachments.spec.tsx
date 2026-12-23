import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import {
  SOCKET_EVENT,
  type TaskAttachment,
  type WorkspaceRole,
} from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { fakeSocket } from '@shared/testing/fake-socket'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  DOCUMENT_ATTACHMENT,
  FOOTER_TASK,
  PICTURE_ATTACHMENT,
  TASKS,
  stubTasksApi,
} from '../../testing'
import './task-attachments'

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

const OTHER_TAB_ID = '0b5e8f7a-4c1d-4e2b-9a3f-6d8c1e2f3a4b'

const ARCHIVED_TASK = { ...FOOTER_TASK, key: 'OLD-1' }

const BOTH = [PICTURE_ATTACHMENT, DOCUMENT_ATTACHMENT]

interface RenderBlockOptions {
  role?: WorkspaceRole
  isArchived?: boolean
  attachments?: readonly TaskAttachment[]
  isFailing?: boolean
}

async function renderBlock(options: RenderBlockOptions = {}) {
  const {
    role = 'member',
    isArchived = false,
    attachments = BOTH,
    isFailing = false,
  } = options

  const api = stubTasksApi({ ...WORKSPACE, role }, [PROJECT, ARCHIVED_PROJECT], {
    tasks: isArchived ? [ARCHIVED_TASK] : TASKS,
    attachments: { [isArchived ? 'OLD-1' : 'WEB-1']: attachments },
  })

  api.failAttachments(isFailing)

  await renderRoute(
    isArchived ? '/workspaces/ada-lab/projects/OLD/tasks/1' : TASK_URL,
  )

  const dialog = within(await screen.findByRole('dialog'))

  const block = within(await dialog.findByRole('region', { name: 'Вкладення' }))

  return { ...api, dialog, block }
}

function rowOf(block: ReturnType<typeof within>, name: string) {
  const row = block.getByText(name).closest('li')

  if (!row) throw new Error(`No row for ${name}`)

  return within(row)
}

beforeEach(() => stubMatchMedia(true))

describe('The attachments of a task', () => {
  test('stand under the description and before the subtasks', async () => {
    const { dialog } = await renderBlock()

    const headings = dialog
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent)

    expect(headings.indexOf('Вкладення')).toBeGreaterThanOrEqual(0)
    expect(headings.indexOf('Вкладення')).toBeLessThan(headings.indexOf('Підзадачі'))
  })

  test('show the name, the size, the person and the time', async () => {
    const { block } = await renderBlock()

    await block.findByRole('list', { name: 'Файли задачі' })

    const picture = rowOf(block, 'screenshot.png')

    expect(picture.getByText('screenshot.png')).toHaveAttribute(
      'title',
      'screenshot.png',
    )
    expect(picture.getByText('200 кБ')).toBeVisible()
    expect(picture.getByText(PICTURE_ATTACHMENT.createdBy?.name ?? '')).toBeVisible()
    expect(picture.getByRole('img', { name: 'screenshot.png' })).toHaveAttribute(
      'loading',
      'lazy',
    )

    const report = rowOf(block, 'Звіт за грудень.pdf')

    expect(report.getByText('1,5 МБ')).toBeVisible()
    expect(report.getByText('Видалений користувач')).toBeVisible()
    expect(report.queryByRole('img')).not.toBeInTheDocument()
  })

  test('download a file and open the original of a picture in a new tab', async () => {
    const { block } = await renderBlock()

    const download = await block.findByRole('link', {
      name: 'Завантажити Звіт за грудень.pdf',
    })

    expect(download).toHaveAttribute('href', DOCUMENT_ATTACHMENT.url)
    expect(download).toHaveAttribute('target', '_blank')
    expect(download).toHaveAttribute('rel', 'noopener noreferrer')
    expect(
      block.getByRole('link', { name: 'Відкрити оригінал screenshot.png' }),
    ).toHaveAttribute('href', PICTURE_ATTACHMENT.url)
  })

  test('say so when there are none', async () => {
    const { block } = await renderBlock({ attachments: [] })

    expect(await block.findByText('Вкладень немає')).toBeVisible()
  })

  test('offer a retry when they fail to load', async () => {
    const { block, failAttachments } = await renderBlock({ isFailing: true })

    expect(await block.findByText('Не вдалося завантажити вкладення')).toBeVisible()

    failAttachments(false)
    fireEvent.click(block.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(await block.findByText('screenshot.png')).toBeVisible()
  })

  test('are fetched again when a preview fails to load', async () => {
    const { block, setAttachments } = await renderBlock()

    const image = await block.findByRole('img', { name: 'screenshot.png' })

    const previewUrl = 'https://s3.test/screenshot-preview.webp?fresh'

    setAttachments('WEB-1', [{ ...PICTURE_ATTACHMENT, previewUrl }])
    fireEvent.error(image)

    await waitFor(() => {
      expect(block.getByRole('img', { name: 'screenshot.png' })).toHaveAttribute(
        'src',
        previewUrl,
      )
    })
  })

  test('are asked for once when a preview keeps failing', async () => {
    const { block, fetchMock } = await renderBlock()

    const image = await block.findByRole('img', { name: 'screenshot.png' })
    const countRequests = () => {
      return fetchMock.mock.calls.filter(([{ method, url }]) => {
        return method === 'GET' && url.endsWith('/attachments')
      }).length
    }
    const requests = countRequests()

    fireEvent.error(image)

    await waitFor(() => expect(countRequests()).toBe(requests + 1))
    await new Promise((resolve) => setTimeout(resolve, 100))

    expect(countRequests()).toBe(requests + 1)
    expect(block.queryByRole('img', { name: 'screenshot.png' })).toBeNull()
  })

  test('are removed after a confirmation, the focus on the heading', async () => {
    const { block } = await renderBlock()

    fireEvent.click(
      await block.findByRole('button', { name: 'Видалити screenshot.png' }),
    )

    const confirm = within(
      await screen.findByRole('dialog', { name: 'Видалити вкладення?' }),
    )

    expect(block.getByText('screenshot.png')).toBeVisible()

    fireEvent.click(confirm.getByRole('button', { name: 'Видалити' }))

    await waitFor(() => {
      expect(block.queryByText('screenshot.png')).not.toBeInTheDocument()
    })
    expect(block.getByRole('heading', { name: 'Вкладення' })).toHaveFocus()
  })

  test('stay with an error when the removal fails', async () => {
    const { block, failAttachmentWrites } = await renderBlock()

    failAttachmentWrites(true)
    fireEvent.click(
      await block.findByRole('button', { name: 'Видалити screenshot.png' }),
    )
    fireEvent.click(
      within(
        await screen.findByRole('dialog', { name: 'Видалити вкладення?' }),
      ).getByRole('button', { name: 'Видалити' }),
    )

    expect(await block.findByRole('alert')).toHaveTextContent(
      'Не вдалося видалити вкладення',
    )
    expect(block.getByText('screenshot.png')).toBeVisible()
  })

  test('are removed by a guest only when the guest added them', async () => {
    const { block } = await renderBlock({ role: 'guest' })

    expect(
      await block.findByRole('button', { name: 'Видалити screenshot.png' }),
    ).toBeVisible()
    expect(
      block.queryByRole('button', { name: 'Видалити Звіт за грудень.pdf' }),
    ).not.toBeInTheDocument()
  })

  test('are not removed in an archived project', async () => {
    const { block } = await renderBlock({ isArchived: true, role: 'owner' })

    await block.findByText('screenshot.png')

    expect(
      block.queryByRole('button', { name: /^Видалити/ }),
    ).not.toBeInTheDocument()
  })

  test('are refreshed when another person adds or removes one', async () => {
    const { block, setAttachments } = await renderBlock({ attachments: [] })

    await block.findByText('Вкладень немає')
    act(() => fakeSocket.serverConnects())

    setAttachments('WEB-1', [DOCUMENT_ATTACHMENT])
    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.ATTACHMENT_ADDED, {
        originId: OTHER_TAB_ID,
        projectId: PROJECT.id,
        taskId: FOOTER_TASK.id,
        attachment: DOCUMENT_ATTACHMENT,
      })
    })

    expect(await block.findByText('Звіт за грудень.pdf')).toBeVisible()
  })
})
