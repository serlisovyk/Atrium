import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import type { TaskTemplate, WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { fillField } from '@shared/testing/fill-field'
import { getField } from '@shared/testing/get-field'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { LABELS } from '@features/labels/testing'
import {
  BUG_TEMPLATE,
  FOOTER_TASK,
  IDEA_TEMPLATE,
  IN_PROGRESS_STATUS,
  TASK_TEMPLATES,
  TODO_STATUS,
  stubTasksApi,
} from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const PROJECT_URL = '/workspaces/ada-lab/projects/WEB'

const NEW_TASK = { name: 'Нова задача' }

interface RenderBoardOptions {
  templates?: readonly TaskTemplate[]
  areTemplatesFailing?: boolean
}

async function renderBoard(
  role: WorkspaceRole = 'member',
  url = PROJECT_URL,
  { templates = [], areTemplatesFailing = false }: RenderBoardOptions = {},
) {
  const api = stubTasksApi({ ...WORKSPACE, role }, [PROJECT, ARCHIVED_PROJECT], {
    tasks: [FOOTER_TASK],
    templates,
    labels: LABELS,
  })

  api.failTemplates(areTemplatesFailing)

  const result = await renderRoute(url)

  await screen.findByRole('heading', { level: 2, name: 'Backlog' })

  return { ...api, ...result }
}

function addButton(status: string) {
  return screen.getByRole('button', { name: `Додати задачу: ${status}` })
}

async function findColumn(name: string) {
  const heading = await screen.findByRole('heading', { level: 2, name })

  const column = heading.closest('section')

  if (!column) throw new Error(`No column ${name}`)

  return within(column)
}

async function openDialog() {
  return within(await screen.findByRole('dialog', NEW_TASK))
}

describe('BoardColumn', () => {
  beforeEach(() => stubMatchMedia(true))

  test.each(['owner', 'admin', 'member'] as const)(
    'has a button to add a task to every column for a %s',
    async (role) => {
      await renderBoard(role)

      for (const status of ['Backlog', 'To do', 'In progress', 'Done']) {
        expect(addButton(status)).toBeVisible()
      }
    },
  )

  test('has none for a guest', async () => {
    await renderBoard('guest')

    expect(screen.queryByRole('button', { name: /Додати задачу/ })).toBeNull()
  })

  test('has none in an archived project', async () => {
    await renderBoard('owner', '/workspaces/ada-lab/projects/OLD')

    expect(screen.queryByRole('button', { name: /Додати задачу/ })).toBeNull()
  })

  test('opens the create dialog with the status of its column', async () => {
    await renderBoard()

    fireEvent.click(addButton('In progress'))

    const dialog = await openDialog()

    expect(getField('Статус', dialog)).toHaveValue(IN_PROGRESS_STATUS.id)
  })

  test('shows the form of the dialog at once, with the title in focus', async () => {
    await renderBoard()

    fireEvent.click(addButton('To do'))

    const dialog = await openDialog()

    expect(dialog.queryByRole('status')).toBeNull()
    expect(getField('Статус', dialog)).toHaveValue(TODO_STATUS.id)
    await waitFor(() => expect(dialog.getByLabelText('Назва')).toHaveFocus())
  })

  test('puts the new task at the end of that column', async () => {
    const { fetchMock } = await renderBoard()

    fireEvent.click(addButton('In progress'))

    const dialog = await openDialog()

    fillField('Назва', 'Review the menu')
    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    const column = await findColumn('In progress')

    expect(
      await column.findByRole('link', { name: 'Review the menu' }),
    ).toBeVisible()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    const post = fetchMock.mock.calls
      .map(([request]) => request)
      .find((request) => request.method === 'POST')

    expect(await post?.clone().json()).toMatchObject({
      statusId: IN_PROGRESS_STATUS.id,
    })
  })

  test('leaves the header button on the default status after a column button', async () => {
    await renderBoard()

    fireEvent.click(addButton('In progress'))
    await openDialog()
    fireEvent.click(screen.getByRole('button', { name: 'Закрити' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    fireEvent.click(screen.getByRole('button', NEW_TASK))

    const dialog = await openDialog()

    expect(getField('Статус', dialog)).toHaveValue(TODO_STATUS.id)
  })

  describe('with templates', () => {
    const withTemplates = { templates: TASK_TEMPLATES }

    function openMenu(status: string) {
      const trigger = addButton(status)

      trigger.focus()
      fireEvent.click(trigger)

      return within(
        screen.getByRole('menu', { name: `Додати задачу: ${status}`, hidden: true }),
      )
    }

    async function renderWithTemplates() {
      const rendered = await renderBoard('member', PROJECT_URL, withTemplates)

      await waitFor(() => {
        expect(addButton('To do')).toHaveAttribute('aria-haspopup', 'menu')
      })

      return rendered
    }

    test('makes the plus of a column a menu of two items', async () => {
      await renderWithTemplates()

      const menu = openMenu('In progress')

      expect(
        menu
          .getAllByRole('menuitem', { hidden: true })
          .map(({ textContent }) => textContent),
      ).toEqual(['Нова задача', 'З шаблону…'])
    })

    test('keeps the plain plus while the templates fail to load', async () => {
      await renderBoard('member', PROJECT_URL, {
        ...withTemplates,
        areTemplatesFailing: true,
      })

      expect(addButton('To do')).not.toHaveAttribute('aria-haspopup')

      fireEvent.click(addButton('To do'))

      const dialog = await openDialog()

      expect(dialog.getByLabelText('Назва')).toBeVisible()
      expect(dialog.queryByLabelText('Шаблон')).toBeNull()
    })

    test('opens the plain dialog on the status of the column from «Нова задача»', async () => {
      await renderWithTemplates()

      const menu = openMenu('In progress')

      fireEvent.click(
        menu.getByRole('menuitem', { name: 'Нова задача', hidden: true }),
      )

      const dialog = await openDialog()

      expect(getField('Статус', dialog)).toHaveValue(IN_PROGRESS_STATUS.id)
      expect(dialog.getByLabelText('Шаблон')).toHaveValue('')
      expect(dialog.getByLabelText('Опис')).toHaveValue('')
    })

    test('opens the dialog with the first template chosen on the status of the column from «З шаблону…»', async () => {
      await renderWithTemplates()

      const menu = openMenu('In progress')

      fireEvent.click(
        menu.getByRole('menuitem', { name: 'З шаблону…', hidden: true }),
      )

      const dialog = await openDialog()

      expect(await dialog.findByLabelText('Опис')).toHaveValue('Кроки відтворення')
      expect(dialog.getByLabelText('Шаблон')).toHaveValue(BUG_TEMPLATE.id)
      expect(getField('Статус', dialog)).toHaveValue(IN_PROGRESS_STATUS.id)
      expect(getField('Пріоритет', dialog)).toHaveValue('high')
      await waitFor(() => expect(dialog.getByLabelText('Шаблон')).toHaveFocus())
    })

    test('makes the task from the template in that column', async () => {
      await renderWithTemplates()

      const menu = openMenu('In progress')

      fireEvent.click(
        menu.getByRole('menuitem', { name: 'З шаблону…', hidden: true }),
      )

      const dialog = await openDialog()

      await dialog.findByLabelText('Опис')

      fillField('Назва', 'Login fails')
      fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

      const column = await findColumn('In progress')

      expect(
        await column.findByRole('link', { name: /Баг: Login fails/ }),
      ).toBeVisible()
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    })

    test('keeps what was typed and falls back to «Без шаблону» when the template of «З шаблону…» was deleted meanwhile', async () => {
      const { setTemplates } = await renderWithTemplates()

      const menu = openMenu('In progress')

      fireEvent.click(
        menu.getByRole('menuitem', { name: 'З шаблону…', hidden: true }),
      )

      const dialog = await openDialog()

      await dialog.findByLabelText('Опис')

      setTemplates([IDEA_TEMPLATE])

      fillField('Назва', 'Login fails')
      fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

      expect(await dialog.findByRole('alert')).toHaveTextContent(
        'Щось пішло не так. Спробуйте ще раз',
      )
      await waitFor(() => expect(dialog.getByLabelText('Шаблон')).toHaveValue(''))
      expect(dialog.getByLabelText('Назва')).toHaveValue('Login fails')
      expect(getField('Статус', dialog)).toHaveValue(IN_PROGRESS_STATUS.id)
    })

    test('works from the keyboard alone', async () => {
      await renderWithTemplates()

      const menu = openMenu('To do')

      const first = menu.getByRole('menuitem', { name: 'Нова задача', hidden: true })

      expect(first).toHaveFocus()

      fireEvent.keyDown(
        screen.getByRole('menu', { name: 'Додати задачу: To do', hidden: true }),
        {
          key: 'ArrowDown',
        },
      )

      const fromTemplate = menu.getByRole('menuitem', {
        name: 'З шаблону…',
        hidden: true,
      })

      expect(fromTemplate).toHaveFocus()

      fireEvent.click(fromTemplate)

      expect(await screen.findByRole('dialog', NEW_TASK)).toBeVisible()
    })

    test('leaves the header button on the plain form after «З шаблону…»', async () => {
      await renderWithTemplates()

      const menu = openMenu('In progress')

      fireEvent.click(
        menu.getByRole('menuitem', { name: 'З шаблону…', hidden: true }),
      )
      await openDialog()
      fireEvent.click(screen.getByRole('button', { name: 'Закрити' }))
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

      fireEvent.click(screen.getByRole('button', NEW_TASK))

      const dialog = await openDialog()

      expect(dialog.getByLabelText('Шаблон')).toHaveValue('')
      expect(getField('Статус', dialog)).toHaveValue(TODO_STATUS.id)
    })
  })
})
