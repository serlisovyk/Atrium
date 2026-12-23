import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import type { TaskAttachment, WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { countRequests } from '@shared/testing/count-requests'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { stubXhr } from '@shared/testing/stub-xhr'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { DOCUMENT_ATTACHMENT, FOOTER_TASK, TASKS, stubTasksApi } from '../../testing'
import './task-attachments'

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

const FILES_PATH = '/api/v1/workspaces/ada-lab/files'

const ADD = { name: 'Додати файли' }

const MEGABYTE = 1024 * 1024

const ARCHIVED_TASK = { ...FOOTER_TASK, key: 'OLD-1' }

interface RenderBlockOptions {
  role?: WorkspaceRole
  isArchived?: boolean
  attachments?: readonly TaskAttachment[]
}

async function renderBlock(options: RenderBlockOptions = {}) {
  const { role = 'member', isArchived = false, attachments = [] } = options

  const xhrs = stubXhr()

  const api = stubTasksApi({ ...WORKSPACE, role }, [PROJECT, ARCHIVED_PROJECT], {
    tasks: isArchived ? [ARCHIVED_TASK] : TASKS,
    attachments: { [isArchived ? 'OLD-1' : 'WEB-1']: attachments },
  })

  const rendered = await renderRoute(
    isArchived ? '/workspaces/ada-lab/projects/OLD/tasks/1' : TASK_URL,
  )

  const dialog = within(await screen.findByRole('dialog'))

  const block = within(await dialog.findByRole('region', { name: 'Вкладення' }))

  if (attachments.length === 0) await block.findByText('Вкладень немає')
  else await block.findByRole('list', { name: 'Файли задачі' })

  return { ...api, ...rendered, block, xhrs }
}

function makeFile(name: string, type = 'application/pdf', size = 10) {
  return new File([new Uint8Array(size)], name, { type })
}

function choose(files: File[]) {
  const input = document.querySelector('input[type="file"]')

  if (!input) throw new Error('no file input')

  fireEvent.change(input, { target: { files } })
}

type Block = Awaited<ReturnType<typeof renderBlock>>['block']

function uploadOf(block: Block, name: string) {
  const uploads = within(block.getByRole('list', { name: 'Завантаження' }))

  const row = uploads.getByText(name).closest('li')

  if (!row) throw new Error(`No upload of ${name}`)

  return within(row)
}

async function store(xhrs: ReturnType<typeof stubXhr>, index: number) {
  await waitFor(() => expect(xhrs[index]?.body).not.toBeNull())

  act(() => xhrs[index]?.respond(204))
}

beforeEach(() => stubMatchMedia(true))

describe('Adding files to a task', () => {
  test('shows the progress of every file and lists them when stored', async () => {
    const { block, xhrs } = await renderBlock()

    expect(block.getByRole('button', ADD)).toBeVisible()

    choose([makeFile('a.pdf'), makeFile('b.pdf')])

    await waitFor(() => expect(xhrs).toHaveLength(2))

    act(() => xhrs[0]?.progress(5, 10))

    expect(
      block.getByRole('progressbar', { name: 'Завантаження a.pdf' }),
    ).toHaveValue(50)
    expect(
      block.getByRole('progressbar', { name: 'Завантаження b.pdf' }),
    ).toHaveValue(0)
    expect(block.getByRole('status')).toHaveTextContent('Завантажується файлів: 2')

    await store(xhrs, 0)
    await store(xhrs, 1)

    await waitFor(() => {
      expect(
        block.queryByRole('list', { name: 'Завантаження' }),
      ).not.toBeInTheDocument()
    })
    expect(
      within(block.getByRole('list', { name: 'Файли задачі' })).getAllByRole(
        'listitem',
      ),
    ).toHaveLength(2)
  })

  test('counts the file on the card at once', async () => {
    const { xhrs } = await renderBlock()

    choose([makeFile('a.pdf')])
    await store(xhrs, 0)

    expect(await screen.findByText('1 вкладення')).toBeInTheDocument()
  })

  test('refuses a too big file and a wrong type, the others go on', async () => {
    const { block, xhrs, fetchMock } = await renderBlock()

    choose([
      makeFile('big.pdf', 'application/pdf', 25 * MEGABYTE + 1),
      makeFile('run.exe', 'application/x-msdownload'),
      makeFile('good.pdf'),
    ])

    expect(uploadOf(block, 'big.pdf').getByRole('alert')).toHaveTextContent(
      'Файл завеликий: можна до 25 МБ',
    )
    expect(uploadOf(block, 'run.exe').getByRole('alert')).toHaveTextContent(
      'Цей тип файлу не підходить',
    )

    await waitFor(() => expect(xhrs).toHaveLength(1))

    expect(countRequests(fetchMock, FILES_PATH)).toBe(1)
  })

  test('declares a type the browser does not know by the extension', async () => {
    const { block, xhrs } = await renderBlock()

    choose([
      makeFile('site.zip', 'application/x-zip-compressed'),
      makeFile('notes.md', ''),
    ])

    await waitFor(() => expect(xhrs).toHaveLength(2))

    expect(block.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('sends three files at once, the fourth waits', async () => {
    const { block, xhrs } = await renderBlock()

    choose(['1.pdf', '2.pdf', '3.pdf', '4.pdf'].map((name) => makeFile(name)))

    await waitFor(() => expect(xhrs).toHaveLength(3))

    expect(uploadOf(block, '4.pdf').getByText('У черзі')).toBeVisible()

    await store(xhrs, 0)

    await waitFor(() => expect(xhrs).toHaveLength(4))
    expect(uploadOf(block, '4.pdf').queryByText('У черзі')).not.toBeInTheDocument()
  })

  test('cancels one upload and starts the waiting one', async () => {
    const { block, xhrs } = await renderBlock()

    choose(['1.pdf', '2.pdf', '3.pdf', '4.pdf'].map((name) => makeFile(name)))

    await waitFor(() => expect(xhrs).toHaveLength(3))

    fireEvent.click(
      block.getByRole('button', { name: 'Скасувати завантаження 1.pdf' }),
    )

    expect(xhrs[0]?.abort).toHaveBeenCalled()
    expect(block.queryByText('1.pdf')).not.toBeInTheDocument()
    expect(block.getByRole('heading', { name: 'Вкладення' })).toHaveFocus()
    await waitFor(() => expect(xhrs).toHaveLength(4))
  })

  test('says why one upload failed until it is dismissed', async () => {
    const { block, xhrs } = await renderBlock()

    choose([makeFile('a.pdf')])

    await waitFor(() => expect(xhrs).toHaveLength(1))

    act(() => xhrs[0]?.respond(403))

    expect(await block.findByRole('alert')).toHaveTextContent(
      'Сховище не прийняло файл. Спробуйте ще раз',
    )

    fireEvent.click(
      block.getByRole('button', { name: 'Прибрати повідомлення про a.pdf' }),
    )

    expect(block.queryByText('a.pdf')).not.toBeInTheDocument()
  })

  test('refuses the twenty-first file with the text of the limit', async () => {
    const attachments = Array.from({ length: 19 }, (_, index) => ({
      ...DOCUMENT_ATTACHMENT,
      id: crypto.randomUUID(),
      name: `old-${index}.pdf`,
    }))

    const { block, xhrs } = await renderBlock({ attachments })

    choose([makeFile('20.pdf'), makeFile('21.pdf')])

    expect(uploadOf(block, '21.pdf').getByRole('alert')).toHaveTextContent(
      'У задачі вже максимум файлів',
    )
    await waitFor(() => expect(xhrs).toHaveLength(1))
  })

  test('cancels the running uploads when the dialog is closed', async () => {
    const { xhrs, router } = await renderBlock()

    choose([makeFile('a.pdf')])

    await waitFor(() => expect(xhrs).toHaveLength(1))

    act(() => router.history.push('/workspaces/ada-lab/projects/WEB'))

    await waitFor(() => expect(xhrs[0]?.abort).toHaveBeenCalled())
  })

  test('is open to a guest', async () => {
    const { block } = await renderBlock({ role: 'guest' })

    expect(block.getByRole('button', ADD)).toBeVisible()
  })

  test('is not offered in an archived project', async () => {
    const { block } = await renderBlock({ isArchived: true, role: 'owner' })

    expect(block.queryByRole('button', ADD)).not.toBeInTheDocument()
  })
})
