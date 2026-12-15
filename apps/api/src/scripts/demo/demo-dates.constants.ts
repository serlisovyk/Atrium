import type { DemoShiftTarget } from './demo.types'

export const DEMO_SHIFT_TARGETS: readonly DemoShiftTarget[] = [
  {
    table: 'audit_events',
    scope: 'workspace',
    scopeColumn: 'workspace_id',
    columns: ['created_at'],
  },
  {
    table: 'projects',
    scope: 'workspace',
    scopeColumn: 'workspace_id',
    columns: ['created_at', 'updated_at', 'archived_at'],
  },
  {
    table: 'statuses',
    scope: 'project',
    scopeColumn: 'project_id',
    columns: ['created_at'],
  },
  {
    table: 'labels',
    scope: 'project',
    scopeColumn: 'project_id',
    columns: ['created_at'],
  },
  {
    table: 'sprints',
    scope: 'project',
    scopeColumn: 'project_id',
    columns: ['created_at', 'updated_at'],
  },
  {
    table: 'task_templates',
    scope: 'project',
    scopeColumn: 'project_id',
    columns: ['created_at', 'updated_at'],
  },
  {
    table: 'project_guests',
    scope: 'project',
    scopeColumn: 'project_id',
    columns: ['created_at'],
  },
  {
    table: 'tasks',
    scope: 'project',
    scopeColumn: 'project_id',
    columns: ['created_at', 'updated_at', 'closed_at'],
  },
  {
    table: 'task_events',
    scope: 'task',
    scopeColumn: 'task_id',
    columns: ['created_at'],
  },
  {
    table: 'task_comments',
    scope: 'task',
    scopeColumn: 'task_id',
    columns: ['created_at', 'edited_at'],
  },
  {
    table: 'time_entries',
    scope: 'task',
    scopeColumn: 'task_id',
    columns: ['created_at', 'updated_at'],
  },
  {
    table: 'task_links',
    scope: 'task',
    scopeColumn: 'from_task_id',
    columns: ['created_at'],
  },
]
