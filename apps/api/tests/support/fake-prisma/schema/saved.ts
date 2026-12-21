import { defineModels } from './define-models'

export const savedModels = defineModels({
  savedItem: {
    table: 'savedItems',
    unique: [],
    generate: ['id', 'createdAt'],
    defaults: () => ({ taskId: null, projectId: null }),
  },
})
