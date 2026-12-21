import { waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { i18n } from '@shared/i18n'
import { PROJECT } from '@features/projects/testing'
import { CONTACT_TASK, FOOTER_TASK, stubTasksApi } from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const WORKSPACE_PATH = '/workspaces/ada-lab'

const PROJECT_PATH = `${WORKSPACE_PATH}/projects/WEB`

function stubApi() {
  const api = stubTasksApi(WORKSPACE, [PROJECT], {
    tasks: [FOOTER_TASK, CONTACT_TASK],
  })

  stubFetchHandler(async (request) => {
    const response = await api.fetchMock(request)

    if (response.status === 401) return errorResponse(500, 'INTERNAL')

    return response
  })

  return api
}

function expectTitle(title: string) {
  return waitFor(() => expect(document.title).toBe(title))
}

describe('page titles', () => {
  test.each([
    ['/login', 'Вхід · Atrium'],
    ['/register', 'Реєстрація · Atrium'],
    ['/reset/a-token', 'Новий пароль · Atrium'],
    ['/invite/a-token', 'Запрошення до простору · Atrium'],
  ])('%s is «%s» for a guest', async (path, title) => {
    await renderRoute(path, { isSignedIn: false })

    await expectTitle(title)
  })

  test.each([
    [WORKSPACE_PATH, 'Огляд · Ada Lab · Atrium'],
    [`${WORKSPACE_PATH}/members`, 'Учасники · Ada Lab · Atrium'],
    [`${WORKSPACE_PATH}/log`, 'Журнал · Ada Lab · Atrium'],
    [`${WORKSPACE_PATH}/settings`, 'Налаштування · Ada Lab · Atrium'],
    [`${WORKSPACE_PATH}/projects`, 'Проєкти · Ada Lab · Atrium'],
    [PROJECT_PATH, 'Дошка · WEB · Atrium'],
    [`${PROJECT_PATH}?view=list`, 'Список · WEB · Atrium'],
    [`${PROJECT_PATH}?view=time`, 'Час · WEB · Atrium'],
    [`${PROJECT_PATH}/analytics`, 'Аналітика · WEB · Atrium'],
    [`${PROJECT_PATH}/trash`, 'Кошик · WEB · Atrium'],
    [`${PROJECT_PATH}/settings`, 'Загальне · Налаштування · WEB · Atrium'],
    [`${PROJECT_PATH}/tasks/1`, 'WEB-1 Draw the footer · Atrium'],
    [`${PROJECT_PATH}/tasks/99`, 'WEB-99 · Atrium'],
    ['/account', 'Акаунт · Atrium'],
    ['/account/security', 'Безпека · Акаунт · Atrium'],
    ['/account/access-tokens', 'Токени доступу · Акаунт · Atrium'],
    ['/account/shortcuts', 'Гарячі клавіші · Акаунт · Atrium'],
    ['/account/notifications', 'Сповіщення · Акаунт · Atrium'],
    ['/saved', 'Збережене · Atrium'],
    ['/admin/users', 'Користувачі · Адміністрування · Atrium'],
    ['/admin/audit', 'Журнал акаунтів · Адміністрування · Atrium'],
    ['/admin/jobs', 'Фонові задачі · Адміністрування · Atrium'],
  ])('%s is «%s»', async (path, title) => {
    stubApi()

    await renderRoute(path, { isServerAdmin: true })

    await expectTitle(title)
  })

  test('the backlog address of a project without sprints is the board', async () => {
    stubApi()

    await renderRoute(`${PROJECT_PATH}?view=backlog`)

    await expectTitle('Дошка · WEB · Atrium')
  })

  test('the backlog address of a project with sprints is the backlog', async () => {
    stubTasksApi(WORKSPACE, [{ ...PROJECT, sprintsEnabled: true }])

    await renderRoute(`${PROJECT_PATH}?view=backlog`)

    await expectTitle('Беклог · WEB · Atrium')
  })

  test('an open task without a list is the key alone', async () => {
    const api = stubApi()

    api.failTasks(true)

    await renderRoute(`${PROJECT_PATH}/tasks/1`)

    await expectTitle('WEB-1 · Atrium')
  })

  test.each([
    `${WORKSPACE_PATH}/nothing-here`,
    '/nothing-here',
    '/workspaces/unknown',
    `${WORKSPACE_PATH}/projects/NONE`,
  ])('%s is the page-not-found title', async (path) => {
    stubApi()

    await renderRoute(path)

    await expectTitle('Сторінку не знайдено · Atrium')
  })

  test('a failed load is the error title', async () => {
    const api = stubApi()

    stubFetchHandler((request) => {
      if (new URL(request.url).pathname === '/api/v1/workspaces/ada-lab') {
        return errorResponse(500, 'INTERNAL')
      }

      return api.fetchMock(request)
    })

    await renderRoute(WORKSPACE_PATH)

    await expectTitle('Щось пішло не так · Atrium')
  })

  test('follows the page when the route changes', async () => {
    stubApi()

    const { router } = await renderRoute(PROJECT_PATH)

    await expectTitle('Дошка · WEB · Atrium')

    await router.navigate({ href: `${PROJECT_PATH}/tasks/2` })

    await expectTitle('WEB-2 Write the contact page · Atrium')

    await router.navigate({ href: PROJECT_PATH })

    await expectTitle('Дошка · WEB · Atrium')
  })

  test('is translated when the language changes', async () => {
    stubApi()

    await renderRoute(PROJECT_PATH)

    await expectTitle('Дошка · WEB · Atrium')

    await i18n.changeLanguage('en')

    await expectTitle('Board · WEB · Atrium')

    await i18n.changeLanguage('uk')
  })

  test.each([
    [`${PROJECT_PATH}/settings`, 'General · Settings · WEB · Atrium'],
    [`${PROJECT_PATH}/analytics`, 'Analytics · WEB · Atrium'],
    [`${PROJECT_PATH}/trash`, 'Trash · WEB · Atrium'],
    [WORKSPACE_PATH, 'Overview · Ada Lab · Atrium'],
    ['/nothing-here', 'Page not found · Atrium'],
  ])('%s is «%s» in English after a switch', async (path, title) => {
    stubApi()

    await renderRoute(path)

    await waitFor(() => expect(document.title).not.toBe('Atrium'))

    await i18n.changeLanguage('en')

    await expectTitle(title)

    await i18n.changeLanguage('uk')
  })
})
