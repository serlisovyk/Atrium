import type { TimeReport } from '@atrium/shared'
import { ACTIVE_SPRINT } from '@features/sprints/testing'
import { ADMIN_MEMBER, OWNER_MEMBER } from '@features/members/testing'

export const SPRINT_TIME_REPORT: TimeReport = {
  period: { from: '2026-12-01', to: '2026-12-14', timeZone: 'UTC' },
  sprint: {
    id: ACTIVE_SPRINT.id,
    number: ACTIVE_SPRINT.number,
    name: ACTIVE_SPRINT.name,
  },
  spentMinutes: 330,
  estimateMinutes: 360,
  tasks: [
    {
      key: 'WEB-1',
      number: 1,
      title: 'Draw the footer',
      estimateMinutes: 240,
      spentMinutes: 270,
      differenceMinutes: 30,
    },
    {
      key: 'WEB-2',
      number: 2,
      title: 'Build the menu',
      estimateMinutes: 120,
      spentMinutes: 60,
      differenceMinutes: -60,
    },
    {
      key: 'WEB-3',
      number: 3,
      title: 'Write the contact page',
      estimateMinutes: null,
      spentMinutes: 0,
      differenceMinutes: null,
    },
  ],
  people: [
    {
      userId: OWNER_MEMBER.userId,
      name: OWNER_MEMBER.name,
      avatarUrl: null,
      spentMinutes: 210,
      taskCount: 2,
    },
    {
      userId: ADMIN_MEMBER.userId,
      name: ADMIN_MEMBER.name,
      avatarUrl: null,
      spentMinutes: 120,
      taskCount: 1,
    },
  ],
}

export const PERIOD_TIME_REPORT: TimeReport = {
  ...SPRINT_TIME_REPORT,
  period: { from: '2026-11-14', to: '2026-12-13', timeZone: null },
  sprint: null,
  spentMinutes: 90,
  estimateMinutes: 60,
  tasks: [
    {
      key: 'WEB-5',
      number: 5,
      title: 'Fix the header',
      estimateMinutes: 60,
      spentMinutes: 90,
      differenceMinutes: 30,
    },
  ],
  people: [
    {
      userId: ADMIN_MEMBER.userId,
      name: ADMIN_MEMBER.name,
      avatarUrl: null,
      spentMinutes: 90,
      taskCount: 1,
    },
  ],
}

export const EMPTY_TIME_REPORT: TimeReport = {
  ...PERIOD_TIME_REPORT,
  spentMinutes: 0,
  estimateMinutes: 0,
  tasks: [],
  people: [],
}
