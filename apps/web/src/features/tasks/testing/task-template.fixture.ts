import type { TaskTemplate } from '@atrium/shared'

export const BUG_TEMPLATE_LABEL_ID = 'c0000000-0000-4000-8000-000000000001'

export const BUG_TEMPLATE: TaskTemplate = {
  id: 'd0000000-0000-4000-8000-000000000001',
  name: 'Баг',
  titlePrefix: 'Баг:',
  description: 'Кроки відтворення',
  labelIds: [BUG_TEMPLATE_LABEL_ID],
  priority: 'high',
  estimateMinutes: 60,
  points: 3,
}

export const IDEA_TEMPLATE: TaskTemplate = {
  id: 'd0000000-0000-4000-8000-000000000002',
  name: 'Ідея',
  titlePrefix: '',
  description: '',
  labelIds: [],
  priority: 'none',
  estimateMinutes: null,
  points: null,
}

export const TASK_TEMPLATES: readonly TaskTemplate[] = [BUG_TEMPLATE, IDEA_TEMPLATE]
