import { screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { PROJECT } from '@features/projects/testing'
import { CONTACT_TASK, FOOTER_TASK, stubTasksApi } from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const WORKSPACE_PATH = '/workspaces/ada-lab'

const PROJECT_PATH = `${WORKSPACE_PATH}/projects/WEB`

const MEMBERS = { href: `${WORKSPACE_PATH}/members` }

function stubApi() {
  return stubTasksApi(WORKSPACE, [PROJECT], { tasks: [FOOTER_TASK, CONTACT_TASK] })
}

function getHeading(name: string) {
  return screen.findByRole('heading', { level: 1, name })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useFocusPageOnNavigate', () => {
  test('leaves the focus alone on the first load', async () => {
    stubApi()

    await renderRoute(PROJECT_PATH)

    await getHeading('Website')

    expect(document.body).toHaveFocus()
  })

  test('moves the focus to the heading of the page the path changed to', async () => {
    stubApi()

    const { router } = await renderRoute(PROJECT_PATH)

    await router.navigate(MEMBERS)

    expect(await getHeading('Учасники')).toHaveFocus()
  })

  test('moves the focus without scrolling', async () => {
    stubApi()

    const focus = vi.spyOn(HTMLElement.prototype, 'focus')

    const { router } = await renderRoute(PROJECT_PATH)

    await router.navigate(MEMBERS)

    const heading = await getHeading('Учасники')

    await waitFor(() => expect(heading).toHaveFocus())

    expect(focus.mock.contexts).toContain(heading)
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true })
  })

  test('keeps the focus when only the query string changes', async () => {
    stubApi()

    const { router } = await renderRoute(PROJECT_PATH)

    await getHeading('Website')

    await router.navigate({ href: `${PROJECT_PATH}?view=list` })

    expect(document.body).toHaveFocus()
  })

  test.each([
    ['opens', PROJECT_PATH, `${PROJECT_PATH}/tasks/1`],
    ['closes', `${PROJECT_PATH}/tasks/1`, PROJECT_PATH],
  ])('keeps the focus when a task dialog %s', async (_name, from, to) => {
    stubApi()

    const { router } = await renderRoute(from)

    await getHeading('Website')

    await router.navigate({ href: to })

    await waitFor(() => expect(router.state.location.pathname).toBe(to))

    expect(screen.getByRole('main')).not.toHaveFocus()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Website' }),
    ).not.toHaveFocus()
  })
})
