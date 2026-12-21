import { defineModels } from './define-models'

export const auditModels = defineModels({
  auditEvent: {
    table: 'auditEvents',
    unique: [],
    generate: ['id', 'createdAt'],
    defaults: () => ({
      targetId: null,
      workspaceId: null,
      reason: null,
      details: null,
    }),
  },
})
