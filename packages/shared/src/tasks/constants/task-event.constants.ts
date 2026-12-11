export const TASK_EVENT_TYPE = {
  CREATED: 'created',
  STATUS_CHANGED: 'status_changed',
  ASSIGNEE_CHANGED: 'assignee_changed',
  PRIORITY_CHANGED: 'priority_changed',
  DUE_DATE_CHANGED: 'due_date_changed',
  ESTIMATE_CHANGED: 'estimate_changed',
  PARENT_CHANGED: 'parent_changed',
  TITLE_CHANGED: 'title_changed',
  DESCRIPTION_CHANGED: 'description_changed',
  LABELS_CHANGED: 'labels_changed',
  POINTS_CHANGED: 'points_changed',
  SPRINT_CHANGED: 'sprint_changed',
} as const
