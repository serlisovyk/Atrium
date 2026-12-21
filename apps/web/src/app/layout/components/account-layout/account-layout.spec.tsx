import { act, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { useSidebarStore } from '../../sidebar-store'

const OPEN_ATTRIBUTE = 'data-popover-open'

const ACCOUNT_PATH = '/api/v1/account'

const COLLAPSE = { name: 'Згорнути панель', hidden: true }
const EXPAND = { name: 'Розгорнути панель', hidden: true }

const ADMIN_LINKS = ['Користувачі', 'Журнал акаунтів', 'Фонові задачі']

function link(name: string) {
  return screen.getByRole('link', { name, hidden: true })
}

beforeEach(() => {
  stubFetchHandler((request) =>
    new URL(request.url).pathname === ACCOUNT_PATH
      ? Response.json({ user: AUTH_RESPONSE.user })
      : Response.json({}, { status: 401 }),
  )
})

afterEach(() => {
  localStorage.clear()
  useSidebarStore.setState({ isCollapsed: false })
})

describe('AccountLayout', () => {
  test('lists the general, saved, security, shortcuts and notifications pages in the sidebar', async () => {
    await renderRoute('/account')

    const navigation = screen.getByRole('navigation', { hidden: true })

    expect(
      within(navigation)
        .getAllByRole('link', { hidden: true })
        .map((item) => [item.textContent, item.getAttribute('href')]),
    ).toEqual([
      ['Загальне', '/account'],
      ['Збережене', '/saved'],
      ['Безпека', '/account/security'],
      ['Токени доступу', '/account/access-tokens'],
      ['Гарячі клавіші', '/account/shortcuts'],
      ['Сповіщення', '/account/notifications'],
    ])
  })

  test('links to the privacy page from the general page', async () => {
    await renderRoute('/account')

    expect(
      await screen.findByRole('link', { name: 'Конфіденційність' }),
    ).toHaveAttribute('href', '/privacy')
  })

  test.each([
    ['/account', 'Загальне'],
    ['/account/security', 'Безпека'],
    ['/account/access-tokens', 'Токени доступу'],
    ['/account/shortcuts', 'Гарячі клавіші'],
    ['/account/notifications', 'Сповіщення'],
  ])(
    'opens %s with its name as the one heading and as the current item',
    async (path, name) => {
      await renderRoute(path)

      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
      expect(screen.getByRole('heading', { level: 1, name })).toBeVisible()
      expect(link(name)).toHaveAttribute('aria-current', 'page')
      expect(
        within(screen.getByRole('navigation', { hidden: true }))
          .getAllByRole('link', { hidden: true })
          .filter((item) => item.hasAttribute('aria-current')),
      ).toHaveLength(1)
    },
  )

  test('lists every group of keys on the shortcuts page, the workspace ones muted', async () => {
    await renderRoute('/account/shortcuts')

    const main = within(screen.getByRole('main'))

    expect(main.getByText('Навігація')).toBeInTheDocument()
    expect(main.getByText('Інтерфейс')).toBeInTheDocument()
    expect(main.getByText('Огляд').closest('div')).toHaveAttribute(
      'data-muted',
      'true',
    )
  })

  test('puts the page in the content column of the main area', async () => {
    await renderRoute('/account/security')

    expect(screen.getByRole('main').firstElementChild).toContainElement(
      screen.getByRole('heading', { level: 1, name: 'Безпека' }),
    )
  })

  describe('the admin items', () => {
    test('shows a server admin the users, the account log and the jobs after the pages', async () => {
      await renderRoute('/account', { isServerAdmin: true })

      expect(link('Користувачі')).toHaveAttribute('href', '/admin/users')
      expect(link('Журнал акаунтів')).toHaveAttribute('href', '/admin/audit')
      expect(link('Фонові задачі')).toHaveAttribute('href', '/admin/jobs')
      expect(
        within(screen.getByRole('navigation', { hidden: true }))
          .getAllByRole('link', { hidden: true })
          .map((item) => item.textContent),
      ).toEqual([
        'Загальне',
        'Збережене',
        'Безпека',
        'Токени доступу',
        'Гарячі клавіші',
        'Сповіщення',
        ...ADMIN_LINKS,
      ])
    })

    test('shows an ordinary user none of them', async () => {
      await renderRoute('/account')

      for (const name of ADMIN_LINKS) {
        expect(screen.queryByRole('link', { name, hidden: true })).toBeNull()
      }
    })

    test('opens the admin pages in the same layout, with the item current', async () => {
      await renderRoute('/admin/users', { isServerAdmin: true })

      expect(link('Користувачі')).toHaveAttribute('aria-current', 'page')
      expect(link('Безпека')).toHaveAttribute('href', '/account/security')
    })
  })

  describe('the mobile menu', () => {
    test('opens the sidebar from the menu button and focuses its first link', async () => {
      await renderRoute('/account')

      const navigation = screen.getByRole('navigation', { hidden: true })

      fireEvent.click(screen.getByRole('button', { name: 'Меню' }))

      expect(navigation).toHaveAttribute(OPEN_ATTRIBUTE)
      expect(link('Загальне')).toHaveFocus()
    })

    test('closes it after a link is followed', async () => {
      await renderRoute('/account')

      const navigation = screen.getByRole('navigation', { hidden: true })

      act(() => navigation.showPopover())
      fireEvent.click(link('Безпека'))

      expect(navigation).not.toHaveAttribute(OPEN_ATTRIBUTE)
    })
  })

  describe('collapsing', () => {
    test('collapses with the toggle button and expands again', async () => {
      stubMatchMedia(true)

      await renderRoute('/account')

      fireEvent.click(screen.getByRole('button', COLLAPSE))

      expect(screen.getByRole('button', EXPAND)).toBeInTheDocument()
      expect(link('Безпека')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', EXPAND))

      expect(screen.getByRole('button', COLLAPSE)).toBeInTheDocument()
    })

    test('opens collapsed when the sidebar was collapsed in a workspace', async () => {
      stubMatchMedia(true)
      useSidebarStore.setState({ isCollapsed: true })

      await renderRoute('/account')

      expect(screen.getByRole('button', EXPAND)).toBeInTheDocument()
    })

    test('toggles with Ctrl+B', async () => {
      stubMatchMedia(true)

      await renderRoute('/account')

      fireEvent.keyDown(document.body, { code: 'KeyB', ctrlKey: true })

      expect(screen.getByRole('button', EXPAND)).toBeInTheDocument()
    })
  })

  test('opens the shortcuts dialog with the question mark', async () => {
    stubMatchMedia(true)

    await renderRoute('/account')

    fireEvent.keyDown(document.body, { key: '?', code: 'Slash', shiftKey: true })

    expect(
      await screen.findByRole('dialog', { name: 'Гарячі клавіші' }),
    ).toBeVisible()
  })
})
