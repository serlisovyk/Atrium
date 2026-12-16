import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { countRequests } from '@shared/testing/count-requests'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import {
  ARCHIVED_PROJECT,
  PROJECT,
  SECOND_PROJECT,
  stubProjectsApi,
} from '@features/projects/testing'
import { isSearchOpen, resetSearchStore } from '@features/search/testing'
import { SIDEBAR_PROJECTS_LIMIT, SIDEBAR_STORAGE_KEY } from '../../constants'
import { useSidebarStore } from '../../sidebar-store'
import { Sidebar } from './sidebar'

const OPEN_ATTRIBUTE = 'data-popover-open'

const MODULE_NAMES = ['Планувальник', 'Документи']

const PROJECT_NAMES = ['WEB Website', 'MOB Mobile app']

const PROJECTS = [PROJECT, SECOND_PROJECT]

function makeProjects(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    ...PROJECT,
    id: crypto.randomUUID(),
    key: `P${String.fromCharCode(65 + index)}`,
    name: `Project ${index}`,
  }))
}

const PROJECTS_PATH = '/api/v1/workspaces/ada-lab/projects'

const COLLAPSE = { name: 'Згорнути панель', hidden: true }
const EXPAND = { name: 'Розгорнути панель', hidden: true }

const TOOLTIP = '[role="tooltip"]'

function itemName(item: HTMLElement) {
  const tooltip = item.querySelector(TOOLTIP)?.textContent ?? ''

  return item.textContent.replace(tooltip, '').replace('скоро', '')
}

function tooltipOf(name: string) {
  const tooltip = screen
    .getByRole('link', { name, hidden: true })
    .closest('li')
    ?.querySelector(TOOLTIP)

  if (!tooltip) throw new Error(`No tooltip for ${name}`)

  return tooltip
}

function keysOf(tooltip: Element) {
  return Array.from(
    tooltip.querySelectorAll('kbd'),
    ({ textContent }) => textContent,
  )
}

async function renderSidebar() {
  await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role="owner" />)
}

describe('Sidebar', () => {
  beforeEach(() => {
    stubMatchMedia(true)
    stubProjectsApi()
  })

  afterEach(() => {
    localStorage.clear()
    useSidebarStore.setState({ isCollapsed: false, isProjectsCollapsed: false })
    resetSearchStore()
  })

  describe('search item', () => {
    test('is the first item of the mobile panel and opens the palette', async () => {
      stubMatchMedia(false)

      await renderSidebar()

      const navigation = screen.getByRole('navigation', { hidden: true })
      const item = within(navigation).getAllByRole('listitem', { hidden: true })[0]

      expect(item).toHaveTextContent('Пошук')

      act(() => navigation.showPopover())

      fireEvent.click(
        within(navigation).getByRole('button', { name: 'Пошук', hidden: true }),
      )

      expect(isSearchOpen()).toBe(true)
      expect(navigation).not.toHaveAttribute(OPEN_ATTRIBUTE)
    })

    test('is not in the panel from the desktop width up', async () => {
      await renderSidebar()

      expect(
        screen.queryByRole('button', { name: 'Пошук', hidden: true }),
      ).not.toBeInTheDocument()
    })
  })

  test('lists the coming-soon modules as text, not links, each with its badge', async () => {
    await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role="owner" />)

    const navigation = screen.getByRole('navigation', { hidden: true })

    expect(
      screen.queryByRole('link', { name: 'Планувальник', hidden: true }),
    ).toBeNull()
    expect(within(navigation).getByText('Планувальник')).toBeInTheDocument()
    expect(within(navigation).getByText('Документи')).toBeInTheDocument()
    expect(within(navigation).queryByText('Чат')).toBeNull()
    expect(within(navigation).getAllByText('скоро')).toHaveLength(2)
  })

  test('has no coming-soon item for the tasks, the projects replace it', async () => {
    await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role="owner" />)

    expect(screen.queryByText('Задачі')).toBeNull()
  })

  test('lists the items in the order of the design, the active projects under Projects', async () => {
    await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role="owner" />)

    await screen.findByRole('link', { name: /Website/, hidden: true })

    const navigation = screen.getByRole('navigation', { hidden: true })

    expect(
      within(navigation)
        .getAllByRole('listitem', { hidden: true })
        .map((item) => itemName(item)),
    ).toEqual([
      'Огляд',
      'Мої задачі',
      'Проєкти',
      ...PROJECT_NAMES,
      ...MODULE_NAMES,
      'Учасники',
      'Налаштування',
      'Журнал',
    ])
  })

  test.each(['owner', 'admin'] as const)(
    'shows a %s the members, settings and log links',
    async (role) => {
      await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role={role} />)

      const navigation = screen.getByRole('navigation', { hidden: true })

      expect(
        within(navigation).getByRole('link', { name: 'Учасники', hidden: true }),
      ).toHaveAttribute('href', '/workspaces/ada-lab/members')
      expect(
        within(navigation).getByRole('link', { name: 'Налаштування', hidden: true }),
      ).toHaveAttribute('href', '/workspaces/ada-lab/settings')
      expect(
        within(navigation).getByRole('link', { name: 'Журнал', hidden: true }),
      ).toHaveAttribute('href', '/workspaces/ada-lab/log')
      expect(within(navigation).getAllByText('скоро')).toHaveLength(2)
    },
  )

  test.each(['member', 'guest'] as const)(
    'shows a %s the members link and no settings or log',
    async (role) => {
      await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role={role} />)

      const navigation = screen.getByRole('navigation', { hidden: true })

      expect(
        within(navigation).getByRole('link', { name: 'Учасники', hidden: true }),
      ).toHaveAttribute('href', '/workspaces/ada-lab/members')
      expect(within(navigation).queryByText('Налаштування')).toBeNull()
      expect(within(navigation).queryByText('Журнал')).toBeNull()
      expect(within(navigation).getAllByText('скоро')).toHaveLength(2)
    },
  )

  test.each(['owner', 'member', 'guest'] as const)(
    'links My tasks to its page for a %s',
    async (role) => {
      await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role={role} />)

      expect(
        screen.getByRole('link', { name: 'Мої задачі', hidden: true }),
      ).toHaveAttribute('href', '/workspaces/ada-lab/my-tasks')
    },
  )

  test('links the overview to the workspace of the slug', async () => {
    await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role="owner" />)

    expect(
      screen.getByRole('link', { name: 'Огляд', hidden: true }),
    ).toHaveAttribute('href', '/workspaces/ada-lab')
  })

  test('closes the mobile panel after a link is followed', async () => {
    await renderWithRouter(<Sidebar id="sidebar" slug="ada-lab" role="owner" />)

    const navigation = screen.getByRole('navigation', { hidden: true })

    act(() => navigation.showPopover())

    expect(navigation).toHaveAttribute(OPEN_ATTRIBUTE)

    fireEvent.click(
      within(navigation).getByRole('link', { name: 'Огляд', hidden: true }),
    )

    expect(navigation).not.toHaveAttribute(OPEN_ATTRIBUTE)
  })

  describe('shortcuts', () => {
    test.each([
      'Огляд',
      'Мої задачі',
      'Проєкти',
      'Учасники',
      'Налаштування',
      'Журнал',
    ])(
      'gives the %s link no aria-keyshortcuts, a space would read as alternatives',
      async (name) => {
        await renderSidebar()

        expect(screen.getByRole('link', { name, hidden: true })).not.toHaveAttribute(
          'aria-keyshortcuts',
        )
      },
    )

    test('shows only the keys in the tooltip when expanded, not the name', async () => {
      stubMatchMedia(true)

      await renderSidebar()

      const tooltip = tooltipOf('Учасники')

      fireEvent.focus(screen.getByRole('link', { name: 'Учасники', hidden: true }))

      expect(tooltip).toHaveAttribute(OPEN_ATTRIBUTE)
      expect(tooltip).toHaveTextContent(/^GU$/)
      expect(keysOf(tooltip)).toEqual(['G', 'U'])
    })

    test('shows the keys of My tasks in its tooltip', async () => {
      stubMatchMedia(true)

      await renderSidebar()

      expect(keysOf(tooltipOf('Мої задачі'))).toEqual(['G', 'M'])
    })

    test('shows the name and the keys in the tooltip when collapsed', async () => {
      stubMatchMedia(true)
      useSidebarStore.setState({ isCollapsed: true })

      await renderSidebar()

      const tooltip = tooltipOf('Журнал')

      expect(tooltip).toHaveTextContent(/^ЖурналGL$/)
      expect(keysOf(tooltip)).toEqual(['G', 'L'])
    })

    test('gives a coming-soon item no keys', async () => {
      await renderSidebar()

      expect(
        screen
          .getByText('Планувальник', { selector: 'span' })
          .closest('li')
          ?.querySelector('kbd'),
      ).toBeNull()
    })
  })

  describe('collapse', () => {
    async function renderCollapsed() {
      stubMatchMedia(true)
      useSidebarStore.setState({ isCollapsed: true })

      await renderSidebar()
    }

    test('offers a button that names the action and points at the sidebar', async () => {
      stubMatchMedia(true)

      await renderSidebar()

      const button = screen.getByRole('button', COLLAPSE)

      expect(button).toHaveAttribute('aria-expanded', 'true')
      expect(button).toHaveAttribute('aria-controls', 'sidebar')
    })

    test('collapses and expands with the button, renaming it', async () => {
      stubMatchMedia(true)

      await renderSidebar()

      fireEvent.click(screen.getByRole('button', COLLAPSE))

      const expand = screen.getByRole('button', EXPAND)

      expect(expand).toHaveAttribute('aria-expanded', 'false')

      fireEvent.click(expand)

      expect(screen.getByRole('button', COLLAPSE)).toHaveAttribute(
        'aria-expanded',
        'true',
      )
    })

    test('keeps the accessible name of every link when collapsed', async () => {
      await renderCollapsed()

      for (const name of [
        'Огляд',
        'Мої задачі',
        'Проєкти',
        'Учасники',
        'Налаштування',
        'Журнал',
      ]) {
        expect(screen.getByRole('link', { name, hidden: true })).toBeInTheDocument()
      }
    })

    test('shows the name of a link as a tooltip on keyboard focus', async () => {
      await renderCollapsed()

      const tooltip = screen.getByText('Огляд', { selector: TOOLTIP })

      expect(tooltip).not.toHaveAttribute(OPEN_ATTRIBUTE)

      fireEvent.focus(screen.getByRole('link', { name: 'Огляд', hidden: true }))

      expect(tooltip).toHaveAttribute(OPEN_ATTRIBUTE)
    })

    test('shows the name of a coming-soon item as a tooltip on hover', async () => {
      await renderCollapsed()

      const tooltip = screen.getByText('Планувальник', { selector: TOOLTIP })

      fireEvent.mouseEnter(tooltip.previousElementSibling ?? tooltip)

      expect(tooltip).toHaveAttribute(OPEN_ATTRIBUTE)
    })

    test('shows no tooltip while expanded for an item without keys', async () => {
      stubMatchMedia(true)

      await renderSidebar()

      expect(screen.queryByText('Планувальник', { selector: TOOLTIP })).toBeNull()
    })

    test('stays expanded below the desktop width whatever is stored', async () => {
      stubMatchMedia(false)

      useSidebarStore.setState({ isCollapsed: true })

      await renderSidebar()

      expect(screen.getByRole('button', COLLAPSE)).toBeInTheDocument()
    })
  })

  describe('projects', () => {
    const PROJECTS_LINK = { name: 'Проєкти', hidden: true }

    const SHOW_ALL_LINK = { name: /Показати всі/, hidden: true }

    const WEBSITE_LINK = { name: /WEB\s*Website/, hidden: true }

    test('links Projects to the list and each active project to its page', async () => {
      await renderSidebar()

      expect(screen.getByRole('link', PROJECTS_LINK)).toHaveAttribute(
        'href',
        '/workspaces/ada-lab/projects',
      )
      expect(await screen.findByRole('link', WEBSITE_LINK)).toHaveAttribute(
        'href',
        '/workspaces/ada-lab/projects/WEB',
      )
    })

    test('gives a long project name its full text as the title', async () => {
      await renderSidebar()

      expect(await screen.findByRole('link', WEBSITE_LINK)).toHaveAttribute(
        'title',
        'Website',
      )
    })

    test('lists no archived project', async () => {
      stubProjectsApi(undefined, [...PROJECTS, ARCHIVED_PROJECT])

      await renderSidebar()

      await screen.findByRole('link', WEBSITE_LINK)

      expect(
        screen.queryByRole('link', { name: /Old site/, hidden: true }),
      ).toBeNull()
    })

    test('shows the first seven projects and a link to all of them', async () => {
      stubProjectsApi(undefined, makeProjects(12))

      await renderSidebar()

      expect(
        await screen.findAllByRole('link', { name: /Project \d+/, hidden: true }),
      ).toHaveLength(SIDEBAR_PROJECTS_LIMIT)
      expect(
        screen.queryByRole('link', { name: /Project 7/, hidden: true }),
      ).toBeNull()
      expect(screen.getByRole('link', SHOW_ALL_LINK)).toHaveAttribute(
        'href',
        '/workspaces/ada-lab/projects',
      )
    })

    test('counts only the active projects in the link to all of them', async () => {
      stubProjectsApi(undefined, [...makeProjects(9), ARCHIVED_PROJECT])

      await renderSidebar()

      expect(
        await screen.findByRole('link', { name: 'Показати всі (9)', hidden: true }),
      ).toBeInTheDocument()
    })

    test('shows no link to all projects when seven or fewer', async () => {
      stubProjectsApi(undefined, makeProjects(SIDEBAR_PROJECTS_LIMIT))

      await renderSidebar()

      await screen.findAllByRole('link', { name: /Project \d+/, hidden: true })

      expect(screen.queryByRole('link', SHOW_ALL_LINK)).toBeNull()
    })

    test('shows the open project beyond the seventh as an eighth row', async () => {
      stubMatchMedia(true)
      stubProjectsApi(undefined, makeProjects(12))

      await renderRoute('/workspaces/ada-lab/projects/PJ')

      const openLink = await screen.findByRole('link', {
        name: /Project 9/,
        hidden: true,
      })

      expect(openLink).toHaveAttribute('aria-current', 'page')
      expect(screen.getByRole('link', SHOW_ALL_LINK)).not.toHaveAttribute(
        'aria-current',
      )

      const navigation = screen.getByRole('navigation', { hidden: true })

      const names = within(navigation)
        .getAllByRole('link', { name: /Project \d+/, hidden: true })
        .map(({ textContent }) => textContent)

      expect(names).toHaveLength(SIDEBAR_PROJECTS_LIMIT + 1)
      expect(names.at(-1)).toMatch(/Project 9/)
      expect(names.slice(0, SIDEBAR_PROJECTS_LIMIT)).toEqual(
        Array.from({ length: SIDEBAR_PROJECTS_LIMIT }, (_, index) =>
          expect.stringMatching(new RegExp(`Project ${index}$`)),
        ),
      )
    })

    describe('fold', () => {
      const FOLD = { name: 'Згорнути проєкти', hidden: true }
      const UNFOLD = { name: 'Розгорнути проєкти', hidden: true }

      test('offers a button that names the action and reports the state', async () => {
        await renderSidebar()

        expect(screen.getByRole('button', FOLD)).toHaveAttribute(
          'aria-expanded',
          'true',
        )
      })

      test('hides the project rows and the link to all, and keeps the Projects link', async () => {
        stubProjectsApi(undefined, makeProjects(12))

        await renderRoute('/workspaces/ada-lab/projects/PJ')
        await screen.findByRole('link', { name: /Project 9/, hidden: true })

        fireEvent.click(screen.getByRole('button', FOLD))

        expect(
          screen.queryByRole('link', { name: /Project \d+/, hidden: true }),
        ).toBeNull()
        expect(screen.queryByRole('link', SHOW_ALL_LINK)).toBeNull()
        expect(screen.getByRole('link', PROJECTS_LINK)).toBeInTheDocument()
        expect(screen.getByRole('button', UNFOLD)).toHaveAttribute(
          'aria-expanded',
          'false',
        )
      })

      test('shows the rows again when unfolded', async () => {
        await renderSidebar()

        fireEvent.click(screen.getByRole('button', FOLD))
        fireEvent.click(screen.getByRole('button', UNFOLD))

        expect(await screen.findByRole('link', WEBSITE_LINK)).toBeInTheDocument()
      })

      test('stays folded after a reload', async () => {
        localStorage.setItem(
          SIDEBAR_STORAGE_KEY,
          JSON.stringify({
            state: { isCollapsed: false, isProjectsCollapsed: true },
            version: 0,
          }),
        )

        await useSidebarStore.persist.rehydrate()
        await renderSidebar()

        expect(screen.getByRole('button', UNFOLD)).toBeInTheDocument()
        expect(screen.queryByRole('link', WEBSITE_LINK)).toBeNull()
      })

      test('still shows the load error while folded', async () => {
        const { failList } = stubProjectsApi()

        failList(true)
        useSidebarStore.setState({ isProjectsCollapsed: true })

        await renderSidebar()

        expect(
          await screen.findByRole('alert', { hidden: true }),
        ).toBeInTheDocument()
      })

      test('has no button in the icon-only sidebar', async () => {
        stubMatchMedia(true)
        useSidebarStore.setState({ isCollapsed: true })

        await renderSidebar()

        expect(screen.queryByRole('button', FOLD)).toBeNull()
        expect(screen.queryByRole('button', UNFOLD)).toBeNull()
      })
    })

    test('adds no row under Projects when the workspace has none', async () => {
      const { fetchMock } = stubProjectsApi(undefined, [])

      await renderSidebar()
      await waitFor(() => expect(countRequests(fetchMock, PROJECTS_PATH)).toBe(1))

      const navigation = screen.getByRole('navigation', { hidden: true })

      expect(
        within(navigation)
          .getAllByRole('listitem', { hidden: true })
          .map((item) => itemName(item)),
      ).toEqual([
        'Огляд',
        'Мої задачі',
        'Проєкти',
        ...MODULE_NAMES,
        'Учасники',
        'Налаштування',
        'Журнал',
      ])
    })

    test('shows an error with a retry under Projects when the list fails', async () => {
      const { failList } = stubProjectsApi()

      failList(true)

      await renderSidebar()

      expect(await screen.findByRole('alert', { hidden: true })).toHaveTextContent(
        'Не вдалося завантажити проєкти',
      )

      failList(false)
      fireEvent.click(
        screen.getByRole('button', { name: 'Спробувати ще раз', hidden: true }),
      )

      expect(await screen.findByRole('link', WEBSITE_LINK)).toBeInTheDocument()
      expect(screen.queryByRole('alert', { hidden: true })).toBeNull()
    })

    test('keeps only the Projects icon with its keys when collapsed', async () => {
      stubMatchMedia(true)
      useSidebarStore.setState({ isCollapsed: true })

      const { fetchMock } = stubProjectsApi()

      await renderSidebar()
      await waitFor(() => expect(countRequests(fetchMock, PROJECTS_PATH)).toBe(1))

      expect(screen.queryByRole('link', WEBSITE_LINK)).toBeNull()

      const tooltip = tooltipOf('Проєкти')

      expect(tooltip).toHaveTextContent(/^ПроєктиGP$/)
      expect(keysOf(tooltip)).toEqual(['G', 'P'])
    })

    test('marks the list as the current item on the list only', async () => {
      stubMatchMedia(true)

      await renderRoute('/workspaces/ada-lab/projects')

      const navigation = within(
        await screen.findByRole('navigation', { hidden: true }),
      )

      expect(await navigation.findByRole('link', PROJECTS_LINK)).toHaveAttribute(
        'aria-current',
        'page',
      )
      expect(await navigation.findByRole('link', WEBSITE_LINK)).not.toHaveAttribute(
        'aria-current',
      )
    })

    test('marks the open project as the current item, not Projects', async () => {
      stubMatchMedia(true)

      await renderRoute('/workspaces/ada-lab/projects/WEB')

      expect(await screen.findByRole('link', WEBSITE_LINK)).toHaveAttribute(
        'aria-current',
        'page',
      )
      expect(screen.getByRole('link', PROJECTS_LINK)).not.toHaveAttribute(
        'aria-current',
      )
    })
  })
})
