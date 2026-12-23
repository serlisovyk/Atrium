import {
  act,
  createEvent,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { stubXhr } from '@shared/testing/stub-xhr'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { DOCUMENT_ATTACHMENT, FOOTER_TASK, TASKS, stubTasksApi } from '../../testing'
import './task-attachments'

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

const OVERLAY_TEXT = 'Відпустіть, щоб додати файли'

const ARCHIVED_TASK = { ...FOOTER_TASK, key: 'OLD-1' }

async function renderDialog({ isArchived = false } = {}) {
  const xhrs = stubXhr()
  const key = isArchived ? 'OLD-1' : 'WEB-1'

  stubTasksApi({ ...WORKSPACE, role: 'member' }, [PROJECT, ARCHIVED_PROJECT], {
    tasks: isArchived ? [ARCHIVED_TASK] : TASKS,
    attachments: { [key]: [DOCUMENT_ATTACHMENT] },
  })

  await renderRoute(
    isArchived ? '/workspaces/ada-lab/projects/OLD/tasks/1' : TASK_URL,
  )

  const dialog = await screen.findByRole('dialog', { name: key })

  await within(dialog).findByRole('list', { name: 'Файли задачі' })

  const title = within(dialog).getByRole('heading', { level: 2 })

  return { dialog, title, xhrs }
}

function fileData(names: string[] = ['a.pdf']) {
  const files = names.map((name) => {
    return new File(['abc'], name, { type: 'application/pdf' })
  })

  return { types: ['Files'], files, dropEffect: 'uninitialized' }
}

function drag(
  type: 'dragEnter' | 'dragOver' | 'drop',
  target: Element,
  dataTransfer: object,
) {
  const event = createEvent[type](target, { dataTransfer })

  act(() => {
    fireEvent(target, event)
  })

  return event
}

function leave(target: Element, relatedTarget: Element | null) {
  const event = createEvent.dragLeave(target)

  Object.defineProperty(event, 'relatedTarget', { value: relatedTarget })

  act(() => {
    fireEvent(target, event)
  })
}

beforeEach(() => stubMatchMedia(true))

describe('Dropping files on the task dialog', () => {
  test('leaves a picture dropped on a markdown field to the text', async () => {
    const { dialog, title, xhrs } = await renderDialog()
    const field = within(dialog).getByRole('textbox', { name: 'Коментар' })
    const file = new File(['abc'], 'a.png', { type: 'image/png' })
    const note = new File(['abc'], 'b.pdf', { type: 'application/pdf' })
    const items = [file, note].map(({ type }) => ({ kind: 'file', type }))
    const dataTransfer = { types: ['Files'], files: [file, note], items }

    drag('dragOver', title, dataTransfer)
    drag('dragOver', field, dataTransfer)

    expect(screen.queryByText(OVERLAY_TEXT)).not.toBeInTheDocument()

    drag('drop', field, dataTransfer)

    expect(field).toHaveDisplayValue(/atrium-upload:/)
    expect(
      within(dialog).getAllByRole('progressbar', { name: /^Завантаження/ }),
    ).toHaveLength(1)
    await waitFor(() => expect(xhrs).toHaveLength(2))
  })

  test('shows an overlay while files are over it, until they leave', async () => {
    const { dialog, title } = await renderDialog()
    const dataTransfer = fileData()

    const event = drag('dragOver', title, dataTransfer)

    expect(event.defaultPrevented).toBe(true)
    expect(dataTransfer.dropEffect).toBe('copy')
    expect(screen.getByText(OVERLAY_TEXT)).toBeVisible()

    leave(title, dialog)

    expect(screen.getByText(OVERLAY_TEXT)).toBeVisible()

    leave(dialog, null)

    expect(screen.queryByText(OVERLAY_TEXT)).not.toBeInTheDocument()
  })

  test('uploads two files dropped outside the block, the dialog stays', async () => {
    const { dialog, title, xhrs } = await renderDialog()

    drag('dragOver', title, fileData())

    const event = drag('drop', title, fileData(['a.pdf', 'b.pdf']))

    expect(event.defaultPrevented).toBe(true)
    expect(screen.queryByText(OVERLAY_TEXT)).not.toBeInTheDocument()
    expect(dialog).toBeVisible()
    expect(
      within(dialog).getAllByRole('progressbar', { name: /^Завантаження/ }),
    ).toHaveLength(2)
    await waitFor(() => expect(xhrs).toHaveLength(2))
  })

  test('takes a drop on the backdrop, which is the dialog itself', async () => {
    const { dialog, xhrs } = await renderDialog()

    const event = drag('drop', dialog, fileData())

    expect(event.defaultPrevented).toBe(true)
    await waitFor(() => expect(xhrs).toHaveLength(1))
  })

  test('leaves a drag of text alone', async () => {
    const { title } = await renderDialog()

    const event = drag('dragOver', title, { types: ['text/plain'], files: [] })

    expect(event.defaultPrevented).toBe(false)
    expect(screen.queryByText(OVERLAY_TEXT)).not.toBeInTheDocument()
  })

  test('leaves a drag of an element of the page alone', async () => {
    const { title, xhrs } = await renderDialog()

    fireEvent.dragStart(title)

    const event = drag('dragOver', title, fileData())

    expect(event.defaultPrevented).toBe(false)
    expect(screen.queryByText(OVERLAY_TEXT)).not.toBeInTheDocument()

    fireEvent.dragEnd(title)
    drag('dragOver', title, fileData())

    expect(screen.getByText(OVERLAY_TEXT)).toBeVisible()
    expect(xhrs).toHaveLength(0)
  })

  test('refuses the drop without the right to add, with nothing on screen', async () => {
    const { title, xhrs } = await renderDialog({ isArchived: true })
    const dataTransfer = fileData()

    const over = drag('dragOver', title, dataTransfer)
    const drop = drag('drop', title, dataTransfer)

    expect(over.defaultPrevented).toBe(true)
    expect(drop.defaultPrevented).toBe(true)
    expect(dataTransfer.dropEffect).toBe('none')
    expect(screen.queryByText(OVERLAY_TEXT)).not.toBeInTheDocument()
    expect(xhrs).toHaveLength(0)
  })

  test('refuses the drop while another dialog is on top', async () => {
    const { dialog, xhrs } = await renderDialog()
    const dataTransfer = fileData()

    fireEvent.click(
      within(dialog).getByRole('button', {
        name: `Видалити ${DOCUMENT_ATTACHMENT.name}`,
      }),
    )

    const confirm = screen.getByRole('dialog', { name: 'Видалити вкладення?' })

    drag('dragOver', confirm, dataTransfer)
    drag('drop', confirm, dataTransfer)

    expect(dataTransfer.dropEffect).toBe('none')
    expect(screen.queryByText(OVERLAY_TEXT)).not.toBeInTheDocument()
    expect(xhrs).toHaveLength(0)
  })
})
