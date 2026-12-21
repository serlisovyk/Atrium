import { defineModels } from './define-models'

export const notificationModels = defineModels({
  notification: {
    table: 'notifications',
    unique: [],
    generate: ['id', 'createdAt'],
    defaults: () => ({
      data: {},
      actorId: null,
      workspaceId: null,
      projectId: null,
      taskId: null,
      readAt: null,
    }),
  },
})
