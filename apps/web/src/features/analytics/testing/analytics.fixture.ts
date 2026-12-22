import type {
  ProjectAnalyticsResponse,
  ProjectWorkloadResponse,
} from '@atrium/shared'
import { ADMIN_MEMBER, OWNER_MEMBER } from '@features/members/testing'
import { ACTIVE_SPRINT, BURNDOWN, VELOCITY_SPRINTS } from '@features/sprints/testing'

const PERIOD = {
  from: '2026-10-19',
  to: '2026-12-14',
  weeks: 8,
  timeZone: 'UTC',
} as const

export const ANALYTICS: ProjectAnalyticsResponse = {
  analytics: {
    period: PERIOD,
    tasks: {
      total: 24,
      byCategory: [
        { category: 'backlog', count: 4 },
        { category: 'unstarted', count: 5 },
        { category: 'started', count: 6 },
        { category: 'done', count: 8 },
        { category: 'canceled', count: 1 },
      ],
      byPriority: [
        { priority: 'none', count: 10 },
        { priority: 'low', count: 4 },
        { priority: 'medium', count: 5 },
        { priority: 'high', count: 3 },
        { priority: 'urgent', count: 2 },
      ],
      overdue: 3,
    },
    throughput: [
      { weekStart: '2026-10-19', completed: 0 },
      { weekStart: '2026-10-26', completed: 1 },
      { weekStart: '2026-11-02', completed: 0 },
      { weekStart: '2026-11-09', completed: 2 },
      { weekStart: '2026-11-16', completed: 1 },
      { weekStart: '2026-11-23', completed: 0 },
      { weekStart: '2026-11-30', completed: 4 },
      { weekStart: '2026-12-07', completed: 3 },
    ],
    cycleTime: { tasks: 6, averageMinutes: 2880, medianMinutes: 1440 },
    spentMinutes: 1230,
    sprints: {
      velocity: [...VELOCITY_SPRINTS],
      active: {
        id: ACTIVE_SPRINT.id,
        number: ACTIVE_SPRINT.number,
        name: ACTIVE_SPRINT.name,
        burndown: BURNDOWN,
      },
    },
  },
}

export const NO_SPRINTS_ANALYTICS: ProjectAnalyticsResponse = {
  analytics: { ...ANALYTICS.analytics, sprints: null },
}

export const NO_ACTIVE_SPRINT_ANALYTICS: ProjectAnalyticsResponse = {
  analytics: {
    ...ANALYTICS.analytics,
    sprints: {
      velocity: [...VELOCITY_SPRINTS],
      active: null,
    },
  },
}

export const EMPTY_ANALYTICS: ProjectAnalyticsResponse = {
  analytics: {
    period: PERIOD,
    tasks: {
      total: 0,
      byCategory: ANALYTICS.analytics.tasks.byCategory.map(({ category }) => ({
        category,
        count: 0,
      })),
      byPriority: ANALYTICS.analytics.tasks.byPriority.map(({ priority }) => ({
        priority,
        count: 0,
      })),
      overdue: 0,
    },
    throughput: ANALYTICS.analytics.throughput.map(({ weekStart }) => ({
      weekStart,
      completed: 0,
    })),
    cycleTime: { tasks: 0, averageMinutes: null, medianMinutes: null },
    spentMinutes: 0,
    sprints: null,
  },
}

export const WORKLOAD: ProjectWorkloadResponse = {
  workload: {
    period: PERIOD,
    people: [
      {
        userId: OWNER_MEMBER.userId,
        name: OWNER_MEMBER.name,
        avatarUrl: null,
        openTasks: 4,
        openEstimateMinutes: 480,
        overdueTasks: 1,
        closedTasks: 5,
        loggedMinutes: 600,
      },
      {
        userId: ADMIN_MEMBER.userId,
        name: ADMIN_MEMBER.name,
        avatarUrl: null,
        openTasks: 7,
        openEstimateMinutes: 0,
        overdueTasks: 2,
        closedTasks: 3,
        loggedMinutes: 630,
      },
      {
        userId: '9c1d0c47-6b0e-4a1f-9d0b-0c8f6a1e0b99',
        name: null,
        avatarUrl: null,
        openTasks: 1,
        openEstimateMinutes: 90,
        overdueTasks: 0,
        closedTasks: 0,
        loggedMinutes: 0,
      },
    ],
    unassigned: {
      openTasks: 3,
      openEstimateMinutes: 60,
      overdueTasks: 0,
      closedTasks: 1,
    },
  },
}
