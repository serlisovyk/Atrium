import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import type { WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { i18n } from '@shared/i18n'
import { errorResponse } from '@shared/testing/error-response'
import { fillField } from '@shared/testing/fill-field'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import {
  ARCHIVED_PROJECT,
  PROJECT,
  SECOND_PROJECT,
  stubProjectsApi,
} from '@features/projects/testing'
import { LABELS } from '@features/labels/testing'
import { stubTasksApi } from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const PROJECTS_PATH = '/api/v1/workspaces/ada-lab/projects'

const CREATE_BUTTON = { name: 'Створити проєкт' }

async function renderProjects(
  role: WorkspaceRole = 'owner',
  projects = [PROJECT, SECOND_PROJECT, ARCHIVED_PROJECT],
) {
  const api = stubProjectsApi({ ...WORKSPACE, role }, projects)

  const result = await renderRoute('/workspaces/ada-lab/projects')

  await screen.findByRole('heading', { level: 1, name: 'Проєкти' })
  await waitFor(() => expect(screen.queryByRole('status')).toBeNull())

  return { ...api, ...result }
}

function getMain() {
  return within(screen.getByRole('main'))
}

describe('ProjectsPage', () => {
  beforeEach(() => stubMatchMedia(true))

  test('lists the active projects as links by key and name under one heading', async () => {
    await renderProjects()

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(getMain().getByRole('link', { name: /WEB\s*Website/ })).toHaveAttribute(
      'href',
      '/workspaces/ada-lab/projects/WEB',
    )
    expect(getMain().getByRole('link', { name: /MOB\s*Mobile app/ })).toBeVisible()
    expect(getMain().getByText('The public site and its blog')).toBeVisible()
  })

  test('lists the archived projects under their own heading, apart from the active', async () => {
    await renderProjects()

    const archive = getMain()
      .getByRole('heading', { level: 2, name: 'Архів' })
      .closest('section')

    if (!archive) throw new Error('No archive section')

    expect(
      within(archive).getByRole('link', { name: /OLD\s*Old site/ }),
    ).toBeVisible()
    expect(within(archive).queryByRole('link', { name: /WEB/ })).toBeNull()
    expect(getMain().getAllByRole('link', { name: /OLD/ })).toHaveLength(1)
  })

  test('has no archive heading while nothing is archived', async () => {
    await renderProjects('owner', [PROJECT])

    expect(screen.queryByRole('heading', { name: 'Архів' })).toBeNull()
  })

  test.each(['owner', 'admin'] as const)(
    'offers a %s the button to create a project',
    async (role) => {
      await renderProjects(role)

      expect(getMain().getByRole('button', CREATE_BUTTON)).toBeVisible()
    },
  )

  test.each(['member', 'guest'] as const)(
    'offers a %s no button to create a project',
    async (role) => {
      await renderProjects(role)

      expect(screen.queryByRole('button', CREATE_BUTTON)).toBeNull()
    },
  )

  test('shows the empty state with the button to an owner', async () => {
    await renderProjects('owner', [])

    expect(
      screen.getByRole('heading', { level: 2, name: 'Проєктів поки немає' }),
    ).toBeVisible()
    expect(getMain().getAllByRole('button', CREATE_BUTTON)).toHaveLength(1)
  })

  test('tells a member who creates projects and offers no button', async () => {
    await renderProjects('member', [])

    expect(
      screen.getByText('Проєкти створюють власник і адміністратор.'),
    ).toBeVisible()
    expect(screen.queryByRole('button', CREATE_BUTTON)).toBeNull()
  })

  test('shows an error with a retry when the list fails to load', async () => {
    const { failList } = stubProjectsApi()

    failList(true)

    await renderRoute('/workspaces/ada-lab/projects')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося завантажити проєкти',
    )

    failList(false)
    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(await getMain().findByRole('link', { name: /WEB/ })).toBeVisible()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  describe('creating a project', () => {
    async function openDialog() {
      const api = await renderProjects()

      fireEvent.click(getMain().getByRole('button', CREATE_BUTTON))

      const dialog = await screen.findByRole('dialog', { name: 'Створити проєкт' })

      return { ...api, dialog: within(dialog) }
    }

    test('suggests the key from the name and sends the project', async () => {
      const { fetchMock, router, dialog } = await openDialog()

      fillField('Назва', 'Сайт')

      expect(dialog.getByLabelText('Ключ')).toHaveValue('SAI')

      fillField('Опис', 'The new site')
      fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

      await waitFor(() =>
        expect(router.state.location.pathname).toBe(
          '/workspaces/ada-lab/projects/SAI',
        ),
      )

      const request = fetchMock.mock.calls
        .map(([call]) => call)
        .find(({ method }) => method === 'POST')

      expect(new URL(request?.url ?? '').pathname).toBe(PROJECTS_PATH)
      await expect(request?.json()).resolves.toEqual({
        name: 'Сайт',
        key: 'SAI',
        description: 'The new site',
      })
      expect(
        await screen.findByRole('heading', { level: 1, name: 'Сайт' }),
      ).toBeVisible()
    })

    test('writes the description in markdown, pictures included', async () => {
      const { dialog } = await openDialog()

      const description = dialog.getByLabelText('Опис')

      expect(description.tagName).toBe('TEXTAREA')
      expect(dialog.getByRole('radio', { name: 'Перегляд' })).toBeInTheDocument()
    })

    test('lets the user type the key, upper-cased', async () => {
      const { dialog } = await openDialog()

      fillField('Назва', 'Сайт')
      fillField('Ключ', 'site')
      fillField('Назва', 'Сайт компанії')

      expect(dialog.getByLabelText('Ключ')).toHaveValue('SITE')
    })

    test('shows a taken key at the key field, keeps the dialog and the name', async () => {
      const { dialog } = await openDialog()

      fillField('Назва', 'Another website')
      fillField('Ключ', 'WEB')
      fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

      const key = dialog.getByLabelText('Ключ')

      await waitFor(() => expect(key).toBeInvalid())

      expect(key).toHaveAccessibleDescription(/Цей ключ уже зайнятий/)
      expect(dialog.getByLabelText('Назва')).toHaveValue('Another website')
      expect(screen.getByRole('dialog', { name: 'Створити проєкт' })).toBeVisible()
    })

    test('asks for a name and a key and sends nothing', async () => {
      const { fetchMock, dialog } = await openDialog()

      fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

      await waitFor(() => expect(dialog.getByLabelText('Назва')).toBeInvalid())

      expect(dialog.getByLabelText('Ключ')).toBeInvalid()
      expect(
        fetchMock.mock.calls.filter(([{ method }]) => method === 'POST'),
      ).toEqual([])
    })

    test('shows a general error on a server failure', async () => {
      const { fetchMock, dialog } = await openDialog()

      fetchMock.mockImplementationOnce(() =>
        Promise.resolve(errorResponse(500, 'INTERNAL')),
      )
      fillField('Назва', 'Сайт')
      fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Щось пішло не так. Спробуйте ще раз',
      )
    })

    describe('copying the statuses', () => {
      const COPY_LABEL = 'Статуси й мітки'

      async function openDialogWithStatuses() {
        const api = stubTasksApi(
          WORKSPACE,
          [PROJECT, SECOND_PROJECT, ARCHIVED_PROJECT],
          {
            labels: LABELS,
          },
        )

        await renderRoute('/workspaces/ada-lab/projects')
        await screen.findByRole('heading', { level: 1, name: 'Проєкти' })
        await waitFor(() => expect(screen.queryByRole('status')).toBeNull())

        fireEvent.click(getMain().getByRole('button', CREATE_BUTTON))

        const dialog = within(
          await screen.findByRole('dialog', { name: 'Створити проєкт' }),
        )

        return { ...api, dialog }
      }

      test('offers the default set and every project, an archived one too', async () => {
        const { dialog } = await openDialog()

        const select = await dialog.findByLabelText(COPY_LABEL)

        expect(select).toHaveValue('')
        expect(
          within(select)
            .getAllByRole('option')
            .map(({ textContent }) => textContent),
        ).toEqual([
          'Стандартні',
          'Як у проєкті Website (WEB)',
          'Як у проєкті Mobile app (MOB)',
          'Як у проєкті Old site (OLD) · в архіві',
        ])
      })

      test('sends the key of the chosen project, an archived one included', async () => {
        const { fetchMock, dialog } = await openDialogWithStatuses()

        fillField('Назва', 'Сайт')
        fireEvent.change(await dialog.findByLabelText(COPY_LABEL), {
          target: { value: 'OLD' },
        })
        fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

        await waitFor(() =>
          expect(
            fetchMock.mock.calls.some(([{ method }]) => method === 'POST'),
          ).toBe(true),
        )

        const request = fetchMock.mock.calls
          .map(([call]) => call)
          .find(({ method }) => method === 'POST')

        await expect(request?.json()).resolves.toEqual({
          name: 'Сайт',
          key: 'SAI',
          description: '',
          copyStatusesFrom: 'OLD',
        })
      })

      test('sends no copyStatusesFrom while the default set is chosen', async () => {
        const { fetchMock, dialog } = await openDialog()

        await dialog.findByLabelText(COPY_LABEL)

        fillField('Назва', 'Сайт')
        fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

        await waitFor(() =>
          expect(
            fetchMock.mock.calls.some(([{ method }]) => method === 'POST'),
          ).toBe(true),
        )

        const request = fetchMock.mock.calls
          .map(([call]) => call)
          .find(({ method }) => method === 'POST')

        await expect(request?.json()).resolves.not.toHaveProperty('copyStatusesFrom')
      })

      describe('the hint', () => {
        test('lists the default statuses in order and no labels at first', async () => {
          const { dialog } = await openDialogWithStatuses()

          expect(
            await dialog.findByLabelText(COPY_LABEL),
          ).toHaveAccessibleDescription(
            'Беклог, До виконання, В роботі, На перевірці, Готово, Скасовано. Без міток.',
          )
        })

        test('follows the chosen project: its statuses and the label count', async () => {
          const { dialog } = await openDialogWithStatuses()

          const select = await dialog.findByLabelText(COPY_LABEL)

          fireEvent.change(select, { target: { value: 'MOB' } })

          expect(select).toHaveAccessibleDescription('Завантаження статусів і міток')
          await waitFor(() =>
            expect(select).toHaveAccessibleDescription(
              'Backlog, To do, In progress, Done. Міток: 3.',
            ),
          )

          fireEvent.change(select, { target: { value: '' } })

          expect(select).toHaveAccessibleDescription(/^Беклог, До виконання/)
        })

        test('says so when the statuses of the project fail to load', async () => {
          const { dialog, failStatuses } = await openDialogWithStatuses()

          const select = await dialog.findByLabelText(COPY_LABEL)

          failStatuses(true)
          fireEvent.change(select, { target: { value: 'WEB' } })

          await waitFor(() =>
            expect(select).toHaveAccessibleDescription(
              'Не вдалося завантажити статуси й мітки',
            ),
          )
        })

        test('speaks English when the interface is English', async () => {
          const { dialog } = await openDialogWithStatuses()

          await act(() => i18n.changeLanguage('en'))

          const select = await dialog.findByLabelText('Statuses and labels')

          expect(select).toHaveAccessibleDescription(
            'Backlog, To do, In progress, Review, Done, Canceled. No labels.',
          )
          expect(within(select).getAllByRole('option')[1]).toHaveTextContent(
            'Same as project Website (WEB)',
          )
        })
      })

      test('has no select while the workspace has no project', async () => {
        await renderProjects('owner', [])

        fireEvent.click(getMain().getByRole('button', CREATE_BUTTON))

        const dialog = within(
          await screen.findByRole('dialog', { name: 'Створити проєкт' }),
        )

        expect(dialog.getByLabelText('Назва')).toBeVisible()
        expect(dialog.queryByLabelText(COPY_LABEL)).toBeNull()
      })

      test('shows a project that is gone at the select', async () => {
        const { fetchMock, dialog } = await openDialogWithStatuses()

        const select = await dialog.findByLabelText(COPY_LABEL)

        fillField('Назва', 'Сайт')
        fireEvent.change(select, { target: { value: 'WEB' } })
        await waitFor(() => expect(select).toHaveAccessibleDescription(/Міток/))
        fetchMock.mockImplementationOnce(() =>
          Promise.resolve(
            errorResponse(400, 'VALIDATION_FAILED', {
              copyStatusesFrom: 'INVALID',
            }),
          ),
        )
        fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

        await waitFor(() => expect(select).toBeInvalid())
      })
    })
  })
})
