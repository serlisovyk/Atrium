import { defineModels } from './define-models'

export const workspaceModels = defineModels({
  workspace: {
    table: 'workspaces',
    unique: [['slug']],
    generate: ['id', 'createdAt', 'updatedAt'],
  },
  membership: {
    table: 'memberships',
    unique: [['userId', 'workspaceId']],
    generate: ['id', 'createdAt'],
  },
  invite: {
    table: 'invites',
    unique: [['tokenHash']],
    generate: ['id', 'createdAt'],
    defaults: () => ({ maxUses: null, usedCount: 0, revokedAt: null }),
    fields: ['maxUses'],
  },
})
