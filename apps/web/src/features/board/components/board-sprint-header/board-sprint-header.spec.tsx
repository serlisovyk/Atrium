import { screen, within } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { TASK_SPRINT_FILTER, type Sprint } from '@atrium/shared'
import { i18n } from '@shared/i18n'
import { renderWithProviders } from '@shared/testing/render-with-providers'
import { ACTIVE_SPRINT } from '@features/sprints/testing'
import type { BoardSprintScope } from '../../types'
import { BoardSprintHeader } from './board-sprint-header'

const SPRINT: Sprint = {
  ...ACTIVE_SPRINT,
  name: 'Sprint 4',
  number: 4,
  startDate: '2026-12-07',
  endDate: '2026-12-18',
  startPoints: 26,
}

interface RenderHeaderOptions {
  sprint?: Sprint
  today?: string
  donePoints?: number
  scope?: BoardSprintScope
}

function renderHeader(options: RenderHeaderOptions = {}) {
  const {
    sprint = SPRINT,
    today = '2026-12-12',
    donePoints = 5,
    scope = TASK_SPRINT_FILTER.ACTIVE,
  } = options

  return renderWithProviders(
    <BoardSprintHeader
      projectKey="APP"
      sprint={sprint}
      plannedSprints={[]}
      scope={scope}
      today={today}
      donePoints={donePoints}
      openCount={0}
      canComplete
      onScopeChange={vi.fn()}
      onCompleted={vi.fn()}
    />,
  )
}

describe('BoardSprintHeader', () => {
  afterEach(() => {
    void i18n.changeLanguage('uk')
  })

  test('shows the name with the active badge on the first line', () => {
    renderHeader()

    const region = screen.getByRole('region', { name: 'Sprint 4' })

    expect(within(region).getByText('Sprint 4')).toBeVisible()
    expect(within(region).getByText('Активний')).toBeVisible()
  })

  test('puts the dates and the goal on a second line', () => {
    renderHeader({ sprint: { ...SPRINT, goal: 'Оплата і бонуси' } })

    expect(
      screen.getByText('7 груд. 2026 р. – 18 груд. 2026 р. · Оплата і бонуси'),
    ).toBeVisible()
  })

  test('leaves out the goal and its separator when there is none', () => {
    renderHeader({ sprint: { ...SPRINT, goal: '' } })

    expect(screen.getByText('7 груд. 2026 р. – 18 груд. 2026 р.')).toBeVisible()
  })

  test('shows the points as a progress bar named by its caption', () => {
    renderHeader()

    const bar = screen.getByRole('progressbar', { name: '5 / 26 поінтів' })

    expect(bar).toHaveAttribute('value', '5')
    expect(bar).toHaveAttribute('max', '26')
    expect(screen.getByText('5 / 26 поінтів')).toBeVisible()
  })

  test('shows an empty bar and 0 / 0 when the sprint started without points', () => {
    renderHeader({ sprint: { ...SPRINT, startPoints: null }, donePoints: 0 })

    const bar = screen.getByRole('progressbar', { name: '0 / 0 поінтів' })

    expect(bar).toHaveAttribute('value', '0')
    expect(Number(bar.getAttribute('max'))).toBeGreaterThan(0)
  })

  test.each([
    ['2026-12-12', 'ще 6 днів'],
    ['2026-12-17', 'ще 1 день'],
    ['2026-12-16', 'ще 2 дні'],
    ['2026-12-18', 'останній день'],
    ['2026-12-20', 'прострочено на 2 дн.'],
  ])('on %s the days line says «%s»', (today, text) => {
    renderHeader({ today })

    expect(screen.getByText(text)).toBeVisible()
  })

  test('uses the Ukrainian plural forms for the days left', () => {
    renderHeader({ today: '2026-12-01' })
    expect(screen.getByText('ще 17 днів')).toBeVisible()
  })

  test('says the days left in English', async () => {
    await i18n.changeLanguage('en')
    renderHeader({ today: '2026-12-17' })

    expect(screen.getByText('1 day left')).toBeVisible()
  })

  test('shows no days line for a sprint without an end date', () => {
    renderHeader({ sprint: { ...SPRINT, startDate: null, endDate: null } })

    expect(screen.queryByText(/ще \d|останній день|прострочено/)).toBeNull()
  })

  test('keeps the complete button', () => {
    renderHeader()

    expect(
      screen.getByRole('button', { name: 'Завершити спринт Sprint 4' }),
    ).toBeVisible()
  })

  test('shows only the switch when the whole project is chosen', () => {
    renderHeader({ scope: TASK_SPRINT_FILTER.ALL })

    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(screen.queryByText('Активний')).toBeNull()
  })
})
