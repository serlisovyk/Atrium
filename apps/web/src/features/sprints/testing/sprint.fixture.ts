import type { Sprint } from '@atrium/shared'

export const FIRST_SPRINT: Sprint = {
  id: 'd0000000-0000-4000-8000-000000000001',
  number: 1,
  name: 'Sprint 1',
  goal: '',
  startDate: null,
  endDate: null,
  state: 'planned',
  startPoints: null,
  completedPoints: null,
  createdAt: '2026-12-08T10:00:00.000Z',
  updatedAt: '2026-12-08T10:00:00.000Z',
}

export const SECOND_SPRINT: Sprint = {
  ...FIRST_SPRINT,
  id: 'd0000000-0000-4000-8000-000000000002',
  number: 2,
  name: 'Sprint 2',
}

export const ACTIVE_SPRINT: Sprint = {
  ...FIRST_SPRINT,
  id: 'd0000000-0000-4000-8000-000000000003',
  number: 3,
  name: 'Sprint 3',
  goal: 'Ship the footer',
  startDate: '2026-12-01',
  endDate: '2026-12-14',
  state: 'active',
  startPoints: 5,
}

export const COMPLETED_SPRINT: Sprint = {
  ...FIRST_SPRINT,
  id: 'd0000000-0000-4000-8000-000000000004',
  number: 4,
  name: 'Sprint 4',
  state: 'completed',
  startPoints: 3,
  completedPoints: 3,
}

export const SPRINTS: readonly Sprint[] = [FIRST_SPRINT, SECOND_SPRINT]
