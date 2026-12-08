import { act, fireEvent, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { Workspace } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { i18n } from '@shared/i18n'
import { WORKSPACE, answerWorkspaces } from '@features/workspaces/testing'
import { fillField } from '@shared/testing/fill-field'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'

const CREATED: Workspace = { ...WORKSPACE, name: 'Мій простір', slug: 'mii-prostir' }

const WORKSPACES_PATH = '/api/v1/workspaces'

function stubApiWithoutWorkspaces(createStatus = 201) {
  const workspaces: Workspace[] = []

  return stubFetchHandler((request) => {
    const { pathname } = new URL(request.url)
    const isCreate = request.method === 'POST' && pathname === WORKSPACES_PATH

    if (isCreate && createStatus === 201) {
      workspaces.push(CREATED)

      return Response.json({ workspace: CREATED }, { status: 201 })
    }

    if (isCreate) return Response.json({}, { status: createStatus })

    return (
      answerWorkspaces(request, workspaces) ?? Response.json({}, { status: 401 })
    )
  })
}

describe('NoWorkspacePage', () => {
  test('asks a person without a workspace to create one, without a sidebar', async () => {
    stubApiWithoutWorkspaces()

    const { router } = await renderRoute('/')

    expect(router.state.location.pathname).toBe('/')
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Створіть простір' }),
    ).toBeVisible()
    expect(
      screen.getByText(
        'Простір — спільне місце для проєктів, задач і документів команди.',
      ),
    ).toBeVisible()
    expect(screen.getByLabelText('Назва')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Створити' })).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Налаштування акаунта' }),
    ).toHaveAttribute('href', '/account')
    expect(screen.getByRole('banner')).toBeVisible()
    expect(
      screen.queryByRole('navigation', { hidden: true }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Меню' })).not.toBeInTheDocument()
  })

  test('is in English when the language is English', async () => {
    stubApiWithoutWorkspaces()

    await renderRoute('/')
    await act(() => i18n.changeLanguage('en'))

    expect(
      screen.getByRole('heading', { level: 1, name: 'Create your workspace' }),
    ).toBeVisible()
    expect(screen.getByLabelText('Name')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Create' })).toBeVisible()
    expect(
      screen.getByText(
        'A workspace is where your team keeps projects, tasks and documents.',
      ),
    ).toBeVisible()
    expect(screen.getByRole('link', { name: 'Account settings' })).toHaveAttribute(
      'href',
      '/account',
    )
  })

  test('creates the workspace and opens it under its slug', async () => {
    stubApiWithoutWorkspaces()

    const { router } = await renderRoute('/')

    fillField('Назва', 'Мій простір')
    fireEvent.click(screen.getByRole('button', { name: 'Створити' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Огляд' }),
    ).toBeVisible()
    expect(router.state.location.pathname).toBe('/workspaces/mii-prostir')
    expect(screen.getByRole('navigation', { hidden: true })).toBeInTheDocument()
  })

  test('shows the error of the server and stays on the root', async () => {
    stubApiWithoutWorkspaces(500)

    const { router } = await renderRoute('/')

    fillField('Назва', 'Мій простір')
    fireEvent.click(screen.getByRole('button', { name: 'Створити' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Щось пішло не так. Спробуйте ще раз',
    )
    expect(router.state.location.pathname).toBe('/')
  })
})
