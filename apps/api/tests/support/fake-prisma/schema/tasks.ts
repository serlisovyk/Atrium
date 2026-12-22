import { defineModels } from './define-models'

export const taskModels = defineModels({
  task: {
    table: 'tasks',
    unique: [['projectId', 'number']],
    fields: ['dueDate'],
    generate: ['id', 'createdAt', 'updatedAt'],
    defaults: () => ({
      description: '',
      assigneeId: null,
      dueDate: null,
      dueSoonRemindedFor: null,
      overdueRemindedFor: null,
      estimateMinutes: null,
      priority: 'none',
      points: null,
      sprintId: null,
      parentId: null,
      closedAt: null,
      deletedAt: null,
      deletedById: null,
      deletedWithParent: false,
    }),
  },
  taskEvent: {
    table: 'taskEvents',
    unique: [],
    generate: ['id', 'createdAt'],
    defaults: () => ({ before: null, after: null }),
  },
  taskComment: {
    table: 'taskComments',
    unique: [],
    generate: ['id', 'createdAt'],
    defaults: () => ({ editedAt: null }),
  },
  timeEntry: {
    table: 'timeEntries',
    unique: [],
    generate: ['id', 'createdAt', 'updatedAt'],
    defaults: () => ({ note: '' }),
  },
  taskTimer: {
    table: 'taskTimers',
    unique: [['userId']],
    generate: ['id'],
  },
  taskLabel: {
    table: 'taskLabels',
    unique: [['taskId', 'labelId']],
  },
  taskLink: {
    table: 'taskLinks',
    unique: [['fromTaskId', 'toTaskId', 'type']],
    generate: ['id', 'createdAt'],
  },
  taskTemplate: {
    table: 'taskTemplates',
    unique: [['projectId', 'nameKey']],
    generate: ['id', 'createdAt', 'updatedAt'],
    defaults: () => ({
      titlePrefix: '',
      description: '',
      priority: 'none',
      estimateMinutes: null,
      points: null,
    }),
  },
  taskTemplateLabel: {
    table: 'taskTemplateLabels',
    unique: [['templateId', 'labelId']],
  },
  taskAttachment: {
    table: 'taskAttachments',
    unique: [['fileId']],
    generate: ['id', 'createdAt'],
  },
  taskWatcher: {
    table: 'taskWatchers',
    unique: [['taskId', 'userId']],
    generate: ['createdAt'],
    defaults: () => ({ unwatchedAt: null }),
  },
})
