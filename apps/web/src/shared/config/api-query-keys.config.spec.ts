import { describe, expect, test } from 'vitest'
import { API_QUERY_KEYS } from './api-query-keys.config'

describe('API_QUERY_KEYS', () => {
  test('holds the keys of the app-wide queries', () => {
    expect(API_QUERY_KEYS.SESSION).toEqual(['session'])
    expect(API_QUERY_KEYS.ACCOUNT).toEqual(['account'])
    expect(API_QUERY_KEYS.WORKSPACES).toEqual(['workspaces'])
    expect(API_QUERY_KEYS.ACCESS_TOKENS).toEqual(['access-tokens'])
  })

  test('holds the prefix of everything under any workspace', () => {
    expect(API_QUERY_KEYS.WORKSPACE_DATA).toEqual(['workspace'])
    expect(API_QUERY_KEYS.workspace('ada-lab').slice(0, 1)).toEqual(
      API_QUERY_KEYS.WORKSPACE_DATA,
    )
  })

  test('builds the keys of a workspace from its slug', () => {
    expect(API_QUERY_KEYS.workspace('ada-lab')).toEqual(['workspace', 'ada-lab'])
    expect(API_QUERY_KEYS.members('ada-lab')).toEqual([
      'workspace',
      'ada-lab',
      'members',
    ])
    expect(API_QUERY_KEYS.invites('ada-lab')).toEqual([
      'workspace',
      'ada-lab',
      'invites',
    ])
  })

  test('builds the keys of the projects under the workspace', () => {
    expect(API_QUERY_KEYS.projects('ada-lab')).toEqual([
      'workspace',
      'ada-lab',
      'projects',
    ])
    expect(API_QUERY_KEYS.project('ada-lab', 'WEB')).toEqual([
      'workspace',
      'ada-lab',
      'projects',
      'WEB',
    ])
  })

  test('builds the key of the people of a project under the project, by search', () => {
    expect(API_QUERY_KEYS.projectMembers('ada-lab', 'WEB', 'Gra')).toEqual([
      'workspace',
      'ada-lab',
      'projects',
      'WEB',
      'members',
      'Gra',
    ])
  })

  test('builds the key of the guests of a project under the project', () => {
    expect(API_QUERY_KEYS.projectGuests('ada-lab', 'WEB')).toEqual([
      'workspace',
      'ada-lab',
      'projects',
      'WEB',
      'guests',
    ])
  })

  test('builds the key of the task templates of a project under the project', () => {
    expect(API_QUERY_KEYS.projectTaskTemplates('ada-lab', 'WEB')).toEqual([
      'workspace',
      'ada-lab',
      'projects',
      'WEB',
      'task-templates',
    ])
  })

  test('builds the key of the sprints of a project under the project', () => {
    expect(API_QUERY_KEYS.projectSprints('ada-lab', 'WEB')).toEqual([
      'workspace',
      'ada-lab',
      'projects',
      'WEB',
      'sprints',
    ])
  })

  test('builds the velocity key under the sprints, so a sprint event refreshes it', () => {
    expect(API_QUERY_KEYS.projectSprintVelocity('ada-lab', 'WEB')).toEqual([
      'workspace',
      'ada-lab',
      'projects',
      'WEB',
      'sprints',
      'velocity',
    ])
  })

  test('builds the burndown key under the tasks, so a task event refreshes it', () => {
    expect(
      API_QUERY_KEYS.projectSprintBurndown(
        'ada-lab',
        'WEB',
        'sprint-1',
        'Europe/Kyiv',
      ),
    ).toEqual([
      'workspace',
      'ada-lab',
      'projects',
      'WEB',
      'tasks',
      'burndown',
      'sprint-1',
      'Europe/Kyiv',
    ])
  })

  test('builds the time report keys under the tasks, so a task event refreshes them', () => {
    const tasks = ['workspace', 'ada-lab', 'projects', 'WEB', 'tasks']

    expect(
      API_QUERY_KEYS.projectSprintTimeReport('ada-lab', 'WEB', 'sprint-1', 'UTC'),
    ).toEqual([...tasks, 'time-report', 'sprint-1', 'UTC'])
    expect(
      API_QUERY_KEYS.projectTimeReport('ada-lab', 'WEB', '2026-12-01', '2026-12-31'),
    ).toEqual([...tasks, 'time-report', '2026-12-01', '2026-12-31'])
  })

  test('builds the keys of the audit logs from the request', () => {
    expect(API_QUERY_KEYS.workspaceAudit('ada-lab', { page: 2 })).toEqual([
      'workspace',
      'ada-lab',
      'audit',
      { page: 2 },
    ])
    expect(
      API_QUERY_KEYS.workspaceAudit('ada-lab', { page: 1, pageSize: 5 }),
    ).toEqual(['workspace', 'ada-lab', 'audit', { page: 1, pageSize: 5 }])
    expect(API_QUERY_KEYS.accountAudit({ page: 3, searchTerm: 'grace' })).toEqual([
      'account-audit',
      { page: 3, searchTerm: 'grace' },
    ])
  })

  test('builds the key of a search under the workspace from its text', () => {
    expect(API_QUERY_KEYS.workspaceSearch('ada-lab', 'foot')).toEqual([
      'workspace',
      'ada-lab',
      'search',
      'foot',
    ])
  })

  test('builds the key of the links of files under the workspace', () => {
    expect(API_QUERY_KEYS.fileLinks('ada-lab', ['id'])).toEqual([
      'workspace',
      'ada-lab',
      'file-links',
      ['id'],
    ])
  })

  test('builds the key of an invite link from its token', () => {
    expect(API_QUERY_KEYS.inviteLink('a-token')).toEqual(['invite-link', 'a-token'])
  })

  test('builds the key of a reset link from its token', () => {
    expect(API_QUERY_KEYS.passwordReset('a-token')).toEqual([
      'password-reset',
      'a-token',
    ])
  })

  test('builds the key of a page of accounts under the admin users key', () => {
    const key = API_QUERY_KEYS.adminUsers('ada', 2)

    expect(key).toEqual(['admin-users', { searchTerm: 'ada', page: 2 }])
    expect(key.slice(0, 1)).toEqual(API_QUERY_KEYS.ADMIN_USERS)
  })

  test('nests the feed of a task under the tasks of its project', () => {
    const key = API_QUERY_KEYS.taskFeed('ada-lab', 'WEB', 3)

    expect(key).toEqual([
      'workspace',
      'ada-lab',
      'projects',
      'WEB',
      'tasks',
      3,
      'feed',
    ])
    expect(key.slice(0, 5)).toEqual(API_QUERY_KEYS.projectTasks('ada-lab', 'WEB'))
  })

  test('nests the trash of a project under its tasks', () => {
    const key = API_QUERY_KEYS.projectTrash('ada-lab', 'WEB')

    expect(key).toEqual([
      'workspace',
      'ada-lab',
      'projects',
      'WEB',
      'tasks',
      'trash',
    ])
    expect(key.slice(0, 5)).toEqual(API_QUERY_KEYS.projectTasks('ada-lab', 'WEB'))
  })

  test('nests the links of a task under the tasks of its project', () => {
    const key = API_QUERY_KEYS.taskLinks('ada-lab', 'WEB', 3)

    expect(key).toEqual([
      'workspace',
      'ada-lab',
      'projects',
      'WEB',
      'tasks',
      3,
      'links',
    ])
    expect(key.slice(0, 5)).toEqual(API_QUERY_KEYS.projectTasks('ada-lab', 'WEB'))
  })

  test('nests the time entries of a task under the tasks of its project', () => {
    const key = API_QUERY_KEYS.taskTimeEntries('ada-lab', 'WEB', 3)

    expect(key).toEqual([
      'workspace',
      'ada-lab',
      'projects',
      'WEB',
      'tasks',
      3,
      'time-entries',
    ])
    expect(key.slice(0, 5)).toEqual(API_QUERY_KEYS.projectTasks('ada-lab', 'WEB'))
  })

  test('nests a list of the tasks of a project under its tasks', () => {
    const key = API_QUERY_KEYS.projectTaskList('ada-lab', 'WEB', { page: 2 })

    expect(key).toEqual([
      'workspace',
      'ada-lab',
      'projects',
      'WEB',
      'tasks',
      'list',
      { page: 2 },
    ])
    expect(key.slice(0, 5)).toEqual(API_QUERY_KEYS.projectTasks('ada-lab', 'WEB'))
  })

  test('nests the keys of the counter and the list under the notifications key', () => {
    expect(API_QUERY_KEYS.NOTIFICATIONS).toEqual(['notifications'])
    expect(API_QUERY_KEYS.NOTIFICATIONS_UNREAD_COUNT).toEqual([
      'notifications',
      'unread-count',
    ])
    expect(API_QUERY_KEYS.NOTIFICATIONS_LIST).toEqual(['notifications', 'list'])
  })

  test('keeps the notification preferences apart from the notifications', () => {
    expect(API_QUERY_KEYS.NOTIFICATION_PREFERENCES).toEqual([
      'notification-preferences',
    ])
  })

  test('holds one key for everything saved', () => {
    expect(API_QUERY_KEYS.SAVED).toEqual(['saved'])
    expect(API_QUERY_KEYS.SAVED_LIST).toEqual(['saved', 'list'])
    expect(API_QUERY_KEYS.SAVED_PROJECTS).toEqual(['saved', 'projects'])
  })

  test('nests the keys of a workspace under its own key', () => {
    const workspace = API_QUERY_KEYS.workspace('ada-lab')

    expect(API_QUERY_KEYS.members('ada-lab').slice(0, 2)).toEqual(workspace)
    expect(API_QUERY_KEYS.invites('ada-lab').slice(0, 2)).toEqual(workspace)
  })
})
