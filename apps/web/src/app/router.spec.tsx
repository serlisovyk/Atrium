import { fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import type { Workspace } from '@atrium/shared'
import {
  SECOND_WORKSPACE,
  WORKSPACE,
  answerWorkspaces,
} from '@features/workspaces/testing'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { countRequests } from '@shared/testing/count-requests'
import { fillField } from '@shared/testing/fill-field'
import { MEMBERS } from '@features/members/testing'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { renderRoute } from './testing/render-route'

const SIGNED_OUT = { isSignedIn: false }

const REFRESH_PATH = '/api/v1/auth/refresh'

const SECURITY_PATH = '/account/security'

interface StubApiOptions {
  hasCookie?: boolean
  workspaces?: readonly Workspace[]
  lastWorkspaceSlug?: string | null
}

function stubApi(options: StubApiOptions = {}) {
  const {
    hasCookie = false,
    workspaces = [WORKSPACE, SECOND_WORKSPACE],
    lastWorkspaceSlug = null,
  } = options

  return stubFetchHandler((request) => {
    const { pathname } = new URL(request.url)
    const workspaceAnswer = answerWorkspaces(request, workspaces, lastWorkspaceSlug)
    const isAuthRequest =
      pathname.endsWith('/login') || pathname.endsWith('/register')
    const isRestore = pathname === REFRESH_PATH && hasCookie
    const isLogout = pathname.endsWith('/logout')
    const isMembers = pathname.endsWith('/members')

    if (isLogout) return new Response(null, { status: 204 })

    if (isMembers) return Response.json({ members: MEMBERS })

    if (workspaceAnswer) return workspaceAnswer

    if (isAuthRequest || isRestore) return Response.json(AUTH_RESPONSE)

    return Response.json({}, { status: 401 })
  })
}

function submitRegister() {
  fillField("Ім'я", 'Ada')
  fillField('Електронна пошта', 'ada@example.com')
  fillField('Пароль', 'correct horse')
  fireEvent.click(screen.getByRole('button', { name: 'Зареєструватися' }))
}

function submitLogin() {
  fillField('Електронна пошта', 'ada@example.com')
  fillField('Пароль', 'correct horse')
  fireEvent.click(screen.getByRole('button', { name: 'Увійти' }))
}

describe('router', () => {
  test('shows the overview of a workspace inside the shell', async () => {
    stubApi()

    await renderRoute('/workspaces/ada-lab')

    const navigation = screen.getByRole('navigation', { hidden: true })

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'Огляд' })).toBeVisible()
    expect(
      within(navigation).getByRole('link', { name: 'Огляд', hidden: true }),
    ).toHaveAttribute('aria-current', 'page')
    expect(
      within(navigation).getByRole('link', { name: 'Огляд', hidden: true }),
    ).toHaveAttribute('href', '/workspaces/ada-lab')
    expect(screen.getByRole('banner')).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Ada Lab' })).toBeVisible()
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Учасники' }),
    ).toBeVisible()
  })

  test.each([
    ['/workspaces/ada-lab/members', 'Учасники'],
    ['/workspaces/ada-lab/settings', 'Налаштування'],
  ])('opens %s', async (path, heading) => {
    stubApi()

    const { router } = await renderRoute(path)

    expect(router.state.location.pathname).toBe(path)
    expect(
      await screen.findByRole('heading', { level: 1, name: heading }),
    ).toBeVisible()
  })

  describe('the old /w addresses', () => {
    test.each([
      ['/w', '/workspaces'],
      ['/w?page=2', '/workspaces?page=2'],
      ['/w/ada-lab', '/workspaces/ada-lab'],
      ['/w/ada-lab/members', '/workspaces/ada-lab/members'],
      ['/w/ada-lab/log?page=2#top', '/workspaces/ada-lab/log?page=2#top'],
    ])('send %s to %s', async (oldPath, newPath) => {
      stubApi()

      const { router } = await renderRoute(oldPath)

      expect(router.state.location.href).toBe(newPath)
      expect(router.history.length).toBe(1)
    })

    test('send a visitor without a session to the login, then to the new address', async () => {
      stubApi()

      const { router } = await renderRoute('/w/study-group', SIGNED_OUT)

      expect(router.state.location.search).toEqual({ redirect: '/w/study-group' })

      submitLogin()

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Огляд' }),
      ).toBeVisible()
      expect(router.state.location.pathname).toBe('/workspaces/study-group')
    })
  })

  test('opens the last opened workspace from the root', async () => {
    stubApi({ lastWorkspaceSlug: 'study-group' })

    const { router } = await renderRoute('/')

    expect(router.state.location.pathname).toBe('/workspaces/study-group')
    expect(screen.getByRole('heading', { level: 1, name: 'Огляд' })).toBeVisible()
  })

  test('opens the first workspace from the root when none was opened last', async () => {
    stubApi()

    const { router } = await renderRoute('/')

    expect(router.state.location.pathname).toBe('/workspaces/ada-lab')
    expect(screen.getByRole('heading', { level: 1, name: 'Огляд' })).toBeVisible()
  })

  test('replaces the root in the history when it opens a workspace', async () => {
    stubApi({ lastWorkspaceSlug: 'study-group' })

    const { router } = await renderRoute('/')

    expect(router.history.length).toBe(1)
  })

  test('asks the API for the workspace it opens', async () => {
    const fetchMock = stubApi()

    await renderRoute('/workspaces/study-group')

    expect(countRequests(fetchMock, '/api/v1/workspaces/study-group')).toBe(1)
  })

  test.each(['/workspaces/someone-elses', '/workspaces/Not_A_Slug'])(
    'shows the not-found page without the sidebar for %s',
    async (path) => {
      stubApi()

      await renderRoute(path)

      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
      expect(
        screen.getByRole('heading', { level: 1, name: 'Сторінку не знайдено' }),
      ).toBeVisible()
      expect(screen.getByRole('link', { name: 'На головну' })).toHaveAttribute(
        'href',
        '/',
      )
      expect(screen.getByRole('banner')).toBeVisible()
      expect(
        screen.queryByRole('navigation', { hidden: true }),
      ).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Меню' })).not.toBeInTheDocument()
    },
  )

  test('shows the not-found page with the sidebar inside a workspace', async () => {
    stubApi()

    await renderRoute('/workspaces/ada-lab/nope')

    expect(
      screen.getByRole('heading', { level: 1, name: 'Сторінку не знайдено' }),
    ).toBeVisible()
    expect(screen.getByRole('navigation', { hidden: true })).toBeInTheDocument()
  })

  test('opens the workspace that the link of the sidebar names', async () => {
    stubApi()

    const { router } = await renderRoute('/workspaces/study-group/nope')

    fireEvent.click(screen.getByRole('link', { name: 'Огляд', hidden: true }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Огляд' }),
    ).toBeVisible()
    expect(router.state.location.pathname).toBe('/workspaces/study-group')
  })

  test('shows the not-found page with a link home inside the shell', async () => {
    stubApi()

    await renderRoute('/nope')

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Сторінку не знайдено' }),
    ).toBeVisible()
    expect(screen.getByRole('link', { name: 'На головну' })).toHaveAttribute(
      'href',
      '/',
    )
    expect(screen.getByRole('banner')).toBeVisible()
    expect(
      screen.queryByRole('navigation', { hidden: true }),
    ).not.toBeInTheDocument()
  })

  test('shows the login screen outside the shell with a link to registration', async () => {
    await renderRoute('/login', SIGNED_OUT)

    expect(screen.getByRole('heading', { level: 1, name: 'Вхід' })).toBeVisible()
    expect(screen.queryByRole('banner')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('link', { name: 'Зареєструватися' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Реєстрація' }),
    ).toBeVisible()
    expect(screen.getByRole('link', { name: 'Увійти' })).toHaveAttribute(
      'href',
      '/login',
    )
  })

  test('opens the last opened workspace after a login', async () => {
    stubApi({ lastWorkspaceSlug: 'study-group' })

    const { router } = await renderRoute('/login', SIGNED_OUT)

    submitLogin()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Огляд' }),
    ).toBeVisible()
    expect(screen.getByRole('banner')).toBeVisible()
    expect(router.state.location.pathname).toBe('/workspaces/study-group')
  })

  test('opens a workspace after a registration', async () => {
    stubApi()

    await renderRoute('/register', SIGNED_OUT)

    fillField("Ім'я", 'Ada')
    fillField('Електронна пошта', 'ada@example.com')
    fillField('Пароль', 'correct horse')
    fireEvent.click(screen.getByRole('button', { name: 'Зареєструватися' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Огляд' }),
    ).toBeVisible()
  })

  describe('the account page', () => {
    test('shows the general page inside the header, next to the account sidebar', async () => {
      stubFetchHandler((request) =>
        new URL(request.url).pathname === '/api/v1/account'
          ? Response.json({ user: AUTH_RESPONSE.user })
          : Response.json({}, { status: 401 }),
      )

      await renderRoute('/account')

      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
      expect(
        screen.getByRole('heading', { level: 1, name: 'Загальне' }),
      ).toBeVisible()
      expect(screen.getByRole('banner')).toBeVisible()
      expect(screen.getByRole('navigation', { hidden: true })).toBeInTheDocument()
      expect(await screen.findByLabelText("Ім'я")).toHaveValue('Ada')
      expect(
        screen.getByRole('heading', { level: 2, name: 'Мова й тема' }),
      ).toBeVisible()
      expect(screen.queryByRole('heading', { level: 2, name: 'Пароль' })).toBeNull()
    })

    test('shows the password and the sessions on the security page', async () => {
      await renderRoute('/account/security')

      expect(
        screen.getByRole('heading', { level: 1, name: 'Безпека' }),
      ).toBeVisible()
      expect(screen.getByRole('heading', { level: 2, name: 'Пароль' })).toBeVisible()
      expect(screen.getByRole('heading', { level: 2, name: 'Сеанси' })).toBeVisible()
    })

    test('logs out on every device after a confirmation and shows the login', async () => {
      const fetchMock = stubFetchHandler((request) => {
        const { pathname } = new URL(request.url)

        if (pathname === '/api/v1/account/logout-all') {
          return new Response(null, { status: 204 })
        }

        return pathname === '/api/v1/account'
          ? Response.json({ user: AUTH_RESPONSE.user })
          : Response.json({}, { status: 401 })
      })

      const { router } = await renderRoute('/account/security')

      fireEvent.click(
        screen.getByRole('button', { name: 'Вийти на всіх пристроях' }),
      )
      fireEvent.click(
        within(screen.getByRole('dialog')).getByRole('button', { name: 'Вийти' }),
      )

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Вхід' }),
      ).toBeVisible()
      expect(router.state.location.pathname).toBe('/login')
      expect(countRequests(fetchMock, '/api/v1/account/logout-all')).toBe(1)
    })

    test('sends a visitor without a session to the login with the address', async () => {
      stubApi()

      const { router } = await renderRoute('/account', SIGNED_OUT)

      expect(screen.getByRole('heading', { level: 1, name: 'Вхід' })).toBeVisible()
      expect(router.state.location.search).toEqual({ redirect: '/account' })
    })

    test('opens from the user link in the header', async () => {
      stubFetchHandler((request) =>
        new URL(request.url).pathname === '/api/v1/account'
          ? Response.json({ user: AUTH_RESPONSE.user })
          : (answerWorkspaces(request, [WORKSPACE]) ??
            Response.json({}, { status: 401 })),
      )

      const { router } = await renderRoute('/')

      fireEvent.click(await screen.findByRole('link', { name: 'Ada' }))

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Загальне' }),
      ).toBeVisible()
      expect(router.state.location.pathname).toBe('/account')
    })
  })

  describe('without a session', () => {
    test('sends the visitor of the root to the login with the address', async () => {
      stubApi()

      const { router } = await renderRoute('/', SIGNED_OUT)

      expect(screen.getByRole('heading', { level: 1, name: 'Вхід' })).toBeVisible()
      expect(screen.queryByRole('banner')).not.toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/login')
      expect(router.state.location.search).toEqual({ redirect: '/' })
    })

    test('sends the visitor of a workspace to the login, then back to it', async () => {
      stubApi()

      const { router } = await renderRoute('/workspaces/study-group', SIGNED_OUT)

      expect(router.state.location.pathname).toBe('/login')
      expect(router.state.location.search).toEqual({
        redirect: '/workspaces/study-group',
      })

      submitLogin()

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Огляд' }),
      ).toBeVisible()
      expect(router.state.location.pathname).toBe('/workspaces/study-group')
    })

    test('keeps the path, the query and the hash of the address', async () => {
      stubApi()

      const { router } = await renderRoute('/nope?filter=open#top', SIGNED_OUT)

      expect(router.state.location.search).toEqual({
        redirect: '/nope?filter=open#top',
      })
    })

    test('leaves the registration open', async () => {
      stubApi()

      const { router } = await renderRoute('/register', SIGNED_OUT)

      expect(router.state.location.pathname).toBe('/register')
      expect(
        screen.getByRole('heading', { level: 1, name: 'Реєстрація' }),
      ).toBeVisible()
    })
  })

  describe('a reload with a valid refresh cookie', () => {
    test('opens the page that was asked for, without passing through the login', async () => {
      const fetchMock = stubApi({ hasCookie: true })

      const { router } = await renderRoute('/nope', SIGNED_OUT)

      expect(router.state.location.pathname).toBe('/nope')
      expect(
        screen.getByRole('heading', { level: 1, name: 'Сторінку не знайдено' }),
      ).toBeVisible()
      expect(screen.queryByRole('heading', { name: 'Вхід' })).not.toBeInTheDocument()
      expect(countRequests(fetchMock, REFRESH_PATH)).toBe(1)
    })
  })

  describe('with a session', () => {
    test.each(['/login', '/register'])(
      'sends the visitor of %s to the last opened workspace',
      async (path) => {
        stubApi({ lastWorkspaceSlug: 'study-group' })

        const { router } = await renderRoute(path)

        expect(router.state.location.pathname).toBe('/workspaces/study-group')
        expect(
          screen.getByRole('heading', { level: 1, name: 'Огляд' }),
        ).toBeVisible()
      },
    )
  })

  describe('the return after a login', () => {
    test('opens the address of the redirect', async () => {
      stubApi()

      const { router } = await renderRoute(
        `/login?redirect=${encodeURIComponent('/nope?filter=open')}`,
        SIGNED_OUT,
      )

      submitLogin()

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Сторінку не знайдено',
        }),
      ).toBeVisible()
      expect(router.state.location.pathname).toBe('/nope')
      expect(router.state.location.search).toEqual({ filter: 'open' })
    })

    test.each(['https://example.com', '//evil.com', '/\\evil.com'])(
      'ignores the external redirect %s',
      async (redirect) => {
        stubApi({ lastWorkspaceSlug: 'study-group' })

        const { router } = await renderRoute(
          `/login?redirect=${encodeURIComponent(redirect)}`,
          SIGNED_OUT,
        )

        submitLogin()

        expect(
          await screen.findByRole('heading', { level: 1, name: 'Огляд' }),
        ).toBeVisible()
        expect(router.state.location.pathname).toBe('/workspaces/study-group')
      },
    )

    test('does not leave the login form in the history', async () => {
      stubApi()

      const { router } = await renderRoute('/login', SIGNED_OUT)

      submitLogin()

      await screen.findByRole('heading', { level: 1, name: 'Огляд' })

      expect(router.history.length).toBe(1)
    })
  })

  describe('the return after a registration', () => {
    test('opens the address of the redirect', async () => {
      stubApi()

      const { router } = await renderRoute(
        `/register?redirect=${encodeURIComponent('/nope?filter=open')}`,
        SIGNED_OUT,
      )

      submitRegister()

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Сторінку не знайдено',
        }),
      ).toBeVisible()
      expect(router.state.location.pathname).toBe('/nope')
      expect(router.state.location.search).toEqual({ filter: 'open' })
    })

    test.each(['https://example.com', '//evil.com', '/\\evil.com'])(
      'ignores the external redirect %s',
      async (redirect) => {
        stubApi({ lastWorkspaceSlug: 'study-group' })

        const { router } = await renderRoute(
          `/register?redirect=${encodeURIComponent(redirect)}`,
          SIGNED_OUT,
        )

        submitRegister()

        expect(
          await screen.findByRole('heading', { level: 1, name: 'Огляд' }),
        ).toBeVisible()
        expect(router.state.location.pathname).toBe('/workspaces/study-group')
      },
    )

    test.each([
      ['/login', 'Зареєструватися', '/register'],
      ['/register', 'Увійти', '/login'],
    ])(
      'the link from %s to the other screen keeps the redirect',
      async (path, name, target) => {
        stubApi()

        await renderRoute(
          `${path}?redirect=${encodeURIComponent('/nope')}`,
          SIGNED_OUT,
        )

        expect(screen.getByRole('link', { name })).toHaveAttribute(
          'href',
          `${target}?redirect=%2Fnope`,
        )
      },
    )
  })

  describe('logout from the security page', () => {
    function logOut() {
      fireEvent.click(screen.getByRole('button', { name: 'Вийти' }))
    }

    test('opens the login without a redirect', async () => {
      stubApi()

      const { router } = await renderRoute(SECURITY_PATH)

      logOut()

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Вхід' }),
      ).toBeVisible()
      expect(router.state.location.pathname).toBe('/login')
      expect(router.state.location.search).toEqual({})
      expect(screen.queryByRole('banner')).not.toBeInTheDocument()
    })

    test('does not let Back reopen the shell', async () => {
      stubApi()

      const { router } = await renderRoute('/nope')

      await router.navigate({ to: SECURITY_PATH })

      logOut()

      await screen.findByRole('heading', { level: 1, name: 'Вхід' })

      router.history.back()

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Вхід' }),
      ).toBeVisible()
      expect(router.state.location.pathname).toBe('/login')
      expect(router.state.location.search).toEqual({ redirect: '/nope' })
      expect(screen.queryByRole('banner')).not.toBeInTheDocument()
    })

    test('removes the cached queries of the user', async () => {
      stubApi()

      const { queryClient } = await renderRoute(SECURITY_PATH)

      queryClient.setQueryData(['tasks'], ['a task'])

      logOut()

      await screen.findByRole('heading', { level: 1, name: 'Вхід' })

      expect(queryClient.getQueryData(['tasks'])).toBeUndefined()
    })
  })

  describe('page transitions', () => {
    const MEMBERS = { to: '/workspaces/$slug/members', params: { slug: 'ada-lab' } }

    function stubViewTransition(supportsTypes = true) {
      const startViewTransition = vi.fn(
        (options: { update: () => Promise<void> | void; types: string[] }) => ({
          updateCallbackDone: Promise.resolve(options.update()),
        }),
      )

      vi.stubGlobal('CSS', { supports: () => supportsTypes })
      Object.defineProperty(document, 'startViewTransition', {
        value: startViewTransition,
        configurable: true,
      })

      return startViewTransition
    }

    afterEach(() => {
      Reflect.deleteProperty(document, 'startViewTransition')
    })

    test('fades the page when the path changes', async () => {
      stubApi()

      const startViewTransition = stubViewTransition()
      const { router } = await renderRoute('/workspaces/ada-lab')

      await router.navigate(MEMBERS)

      expect(startViewTransition).toHaveBeenCalledTimes(1)
      expect(startViewTransition).toHaveBeenCalledWith(
        expect.objectContaining({ types: ['page'] }),
      )
      expect(
        await screen.findByRole('heading', { level: 1, name: 'Учасники' }),
      ).toBeVisible()
    })

    test('runs no transition when only the search changes', async () => {
      stubApi()

      const startViewTransition = stubViewTransition()
      const { router } = await renderRoute('/workspaces/ada-lab/log')

      await router.navigate({
        to: '/workspaces/$slug/log',
        params: { slug: 'ada-lab' },
        search: { page: 2 },
      })

      expect(router.state.location.search).toEqual({ page: 2 })
      expect(startViewTransition).not.toHaveBeenCalled()
    })

    test('runs no transition where the browser cannot tell the types apart', async () => {
      stubApi()

      const startViewTransition = stubViewTransition(false)
      const { router } = await renderRoute('/workspaces/ada-lab')

      await router.navigate(MEMBERS)

      expect(startViewTransition).not.toHaveBeenCalled()
      expect(
        await screen.findByRole('heading', { level: 1, name: 'Учасники' }),
      ).toBeVisible()
    })

    test('navigates without View Transitions', async () => {
      stubApi()

      const { router } = await renderRoute('/workspaces/ada-lab')

      await router.navigate(MEMBERS)

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Учасники' }),
      ).toBeVisible()
    })
  })
})
