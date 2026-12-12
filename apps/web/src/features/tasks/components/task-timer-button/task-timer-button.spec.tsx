import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import type { Timer, WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  CONTACT_TASK,
  FOOTER_TASK,
  TASKS,
  createTimer,
  stubTasksApi,
} from '../../testing'

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

const OWN_TASK = { ...FOOTER_TASK, assigneeId: AUTH_RESPONSE.user.id }

const ARCHIVED_TASK = { ...FOOTER_TASK, key: 'OLD-1' }

interface RenderTimerOptions {
  timer?: Timer | null
  role?: WorkspaceRole
  tasks?: typeof TASKS
  isArchived?: boolean
}

async function renderTimer({
  timer = null,
  role = 'member',
  tasks = TASKS,
  isArchived,
}: RenderTimerOptions = {}) {
  const api = stubTasksApi({ ...WORKSPACE, role }, [PROJECT, ARCHIVED_PROJECT], {
    tasks: isArchived ? [ARCHIVED_TASK] : tasks,
  })

  api.setTimer(timer)

  const result = await renderRoute(
    isArchived ? '/workspaces/ada-lab/projects/OLD/tasks/1' : TASK_URL,
  )

  const dialog = within(await screen.findByRole('dialog'))

  const section = within(await dialog.findByRole('region', { name: 'Час' }))

  const [banner = document.body] = screen.getAllByRole('banner')

  return { ...api, ...result, dialog, section, header: within(banner) }
}

describe('TaskTimerButton', () => {
  beforeEach(() => stubMatchMedia(true))

  test('starts the timer: the button turns to stop and the chip appears', async () => {
    const { section, header } = await renderTimer()

    fireEvent.click(await section.findByRole('button', { name: 'Запустити таймер' }))

    expect(
      await section.findByRole('button', { name: 'Зупинити таймер' }),
    ).toBeEnabled()
    expect(
      await header.findByRole('link', { name: 'Таймер на WEB-1' }),
    ).toBeInTheDocument()
    expect(
      section.queryByRole('button', { name: 'Запустити таймер' }),
    ).not.toBeInTheDocument()
  })

  test('says nothing about a start when no other timer was running', async () => {
    const { section } = await renderTimer()

    fireEvent.click(await section.findByRole('button', { name: 'Запустити таймер' }))

    await section.findByRole('button', { name: 'Зупинити таймер' })
    expect(screen.queryByText(/Записано|Менше хвилини/)).not.toBeInTheDocument()
  })

  test('stops the timer of the task, tells what was saved and lists the entry', async () => {
    const { section } = await renderTimer({ timer: createTimer(FOOTER_TASK) })

    fireEvent.click(await section.findByRole('button', { name: 'Зупинити таймер' }))

    expect(await screen.findByText('Записано 25хв у WEB-1')).toBeInTheDocument()

    const list = await section.findByRole('list', { name: 'Записи часу' })

    expect(within(list).getByText('25хв')).toBeInTheDocument()
    expect(
      await section.findByRole('button', { name: 'Запустити таймер' }),
    ).toBeInTheDocument()
  })

  test('switches the chip from another task and tells what the old timer saved', async () => {
    const { section, header } = await renderTimer({
      timer: createTimer(CONTACT_TASK),
    })

    expect(
      await header.findByRole('link', { name: 'Таймер на WEB-2' }),
    ).toBeInTheDocument()

    fireEvent.click(await section.findByRole('button', { name: 'Запустити таймер' }))

    expect(await screen.findByText('Записано 25хв у WEB-2')).toBeInTheDocument()
    expect(
      await header.findByRole('link', { name: 'Таймер на WEB-1' }),
    ).toBeInTheDocument()
    await waitFor(() => {
      expect(
        header.queryByRole('link', { name: 'Таймер на WEB-2' }),
      ).not.toBeInTheDocument()
    })
  })

  test('says nothing was saved when the old timer ran under a minute', async () => {
    const { section } = await renderTimer({ timer: createTimer(CONTACT_TASK, 0) })

    fireEvent.click(await section.findByRole('button', { name: 'Запустити таймер' }))

    expect(await screen.findByText('Менше хвилини, не записано')).toBeInTheDocument()
  })

  test('tells the start failed and keeps the start button', async () => {
    const { section, failTimer } = await renderTimer()

    const start = await section.findByRole('button', { name: 'Запустити таймер' })

    failTimer(true)
    fireEvent.click(start)

    expect(
      await screen.findByText('Не вдалося запустити таймер'),
    ).toBeInTheDocument()
    expect(section.getByRole('button', { name: 'Запустити таймер' })).toBeEnabled()
  })

  test('is shown to a guest on a task assigned to them', async () => {
    const { section } = await renderTimer({
      role: 'guest',
      tasks: [OWN_TASK, CONTACT_TASK],
    })

    expect(
      await section.findByRole('button', { name: 'Запустити таймер' }),
    ).toBeInTheDocument()
  })

  test('is not shown to a guest on another task', async () => {
    const { section } = await renderTimer({ role: 'guest' })

    await section.findByText('Записів часу ще немає')
    expect(section.queryByRole('button', { name: /таймер/ })).not.toBeInTheDocument()
  })

  test('is not shown in an archived project', async () => {
    const { section } = await renderTimer({ isArchived: true })

    await section.findByText('Записів часу ще немає')
    expect(section.queryByRole('button', { name: /таймер/ })).not.toBeInTheDocument()
  })
})
