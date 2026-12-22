import { defineModels } from './define-models'

export const projectModels = defineModels({
  project: {
    table: 'projects',
    unique: [['workspaceId', 'key'], ['iconFileId']],
    generate: ['id', 'createdAt', 'updatedAt'],
    defaults: () => ({
      description: '',
      taskCounter: 0,
      archivedAt: null,
      iconFileId: null,
      sprintsEnabled: false,
      sprintCounter: 0,
    }),
  },
  projectGuest: {
    table: 'projectGuests',
    unique: [['projectId', 'membershipId']],
    generate: ['id', 'createdAt'],
  },
  status: {
    table: 'statuses',
    unique: [],
    generate: ['id', 'createdAt'],
  },
  label: {
    table: 'labels',
    unique: [['projectId', 'nameKey']],
    generate: ['id', 'createdAt'],
  },
  sprint: {
    table: 'sprints',
    unique: [['projectId', 'number']],
    generate: ['id', 'createdAt', 'updatedAt'],
    defaults: () => ({
      goal: '',
      startDate: null,
      endDate: null,
      state: 'planned',
      startPoints: null,
      completedPoints: null,
    }),
  },
})
