import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { countRequests } from '@shared/testing/count-requests'
import { fillField } from '@shared/testing/fill-field'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { renderRoute } from './testing/render-route'

const SIGNED_OUT = { isSignedIn: false }

const REFRESH_PATH = '/api/v1/auth/refresh'

function stubApi({ hasCookie = false } = {}) {
  return stubFetchHandler((request) => {
    const { pathname } = new URL(request.url)
    const isAuthRequest =
      pathname.endsWith('/login') || pathname.endsWith('/register')
    const isRestore = pathname === REFRESH_PATH && hasCookie
    const isLogout = pathname.endsWith('/logout')

    if (isLogout) return new Response(null, { status: 204 })

    if (isAuthRequest || isRestore) return Response.json(AUTH_RESPONSE)

    return Response.json({}, { status: 401 })
  })
}

function submitLogin() {
  fillField('Електронна пошта', 'ada@example.com')
  fillField('Пароль', 'correct horse')
  fireEvent.click(screen.getByRole('button', { name: 'Увійти' }))
}

describe('router', () => {
  test('shows the overview inside the shell', async () => {
    await renderRoute('/')

    const navigation = screen.getByRole('navigation', { hidden: true })

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'Огляд' })).toBeVisible()
    expect(
      within(navigation).getByRole('link', { name: 'Огляд', hidden: true }),
    ).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('banner')).toBeVisible()
    expect(
      screen.getByRole('heading', { level: 2, name: "Тут з'явиться ваш простір" }),
    ).toBeVisible()
  })

  test('shows the not-found page with a link home inside the shell', async () => {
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
    expect(screen.getByRole('navigation', { hidden: true })).toBeInTheDocument()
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

  test('opens the overview after a login', async () => {
    stubApi()

    await renderRoute('/login', SIGNED_OUT)

    submitLogin()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Огляд' }),
    ).toBeVisible()
    expect(screen.getByRole('banner')).toBeVisible()
  })

  test('opens the overview after a registration', async () => {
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

  describe('without a session', () => {
    test('sends the visitor of the overview to the login with the address', async () => {
      stubApi()

      const { router } = await renderRoute('/', SIGNED_OUT)

      expect(screen.getByRole('heading', { level: 1, name: 'Вхід' })).toBeVisible()
      expect(screen.queryByRole('banner')).not.toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/login')
      expect(router.state.location.search).toEqual({ redirect: '/' })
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
      'sends the visitor of %s to the overview',
      async (path) => {
        const { router } = await renderRoute(path)

        expect(router.state.location.pathname).toBe('/')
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
        stubApi()

        const { router } = await renderRoute(
          `/login?redirect=${encodeURIComponent(redirect)}`,
          SIGNED_OUT,
        )

        submitLogin()

        expect(
          await screen.findByRole('heading', { level: 1, name: 'Огляд' }),
        ).toBeVisible()
        expect(router.state.location.pathname).toBe('/')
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

  describe('logout', () => {
    function logOut() {
      fireEvent.click(screen.getByRole('menuitem', { name: 'Вийти', hidden: true }))
    }

    test('opens the login without a redirect', async () => {
      stubApi()

      const { router } = await renderRoute('/')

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

      await router.navigate({ to: '/' })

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

      const { queryClient } = await renderRoute('/')

      queryClient.setQueryData(['tasks'], ['a task'])

      logOut()

      await screen.findByRole('heading', { level: 1, name: 'Вхід' })

      expect(queryClient.getQueryData(['tasks'])).toBeUndefined()
    })
  })
})
