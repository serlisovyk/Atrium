import { defineModels } from './define-models'

export const fileModels = defineModels({
  file: {
    table: 'files',
    unique: [['key']],
    generate: ['id', 'createdAt'],
    defaults: () => ({
      workspaceId: null,
      claimedAt: null,
      releasedAt: null,
      attachedAt: null,
      previewKey: null,
      status: 'pending',
    }),
  },
})
