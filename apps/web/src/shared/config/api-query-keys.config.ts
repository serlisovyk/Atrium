class ApiQueryKeys {
  readonly SESSION = ['session']
  readonly ME = ['me']
  readonly ACCOUNT = ['account']
  readonly TIMER = ['timer']
  readonly ACCESS_TOKENS = ['access-tokens']

  readonly ADMIN_USERS = ['admin-users']
  readonly ADMIN_JOBS = ['admin-jobs']
  readonly ACCOUNT_AUDIT = ['account-audit']

  readonly WORKSPACES = ['workspaces']
  readonly WORKSPACE_DATA = ['workspace']

  readonly NOTIFICATIONS = ['notifications']
  readonly NOTIFICATIONS_UNREAD_COUNT = [...this.NOTIFICATIONS, 'unread-count']
  readonly NOTIFICATIONS_LIST = [...this.NOTIFICATIONS, 'list']

  readonly NOTIFICATION_PREFERENCES = ['notification-preferences']

  readonly SAVED = ['saved']
  readonly SAVED_LIST = [...this.SAVED, 'list']
  readonly SAVED_PROJECTS = [...this.SAVED, 'projects']

  readonly DELETE_PROJECT = ['delete-project']

  adminUsers(searchTerm: string | undefined, page: number) {
    return [...this.ADMIN_USERS, { searchTerm, page }]
  }

  accountAudit(request: object) {
    return [...this.ACCOUNT_AUDIT, request]
  }

  passwordReset(token: string) {
    return ['password-reset', token]
  }

  workspace(slug: string) {
    return [...this.WORKSPACE_DATA, slug]
  }

  members(slug: string) {
    return [...this.workspace(slug), 'members']
  }

  invites(slug: string) {
    return [...this.workspace(slug), 'invites']
  }

  projects(slug: string) {
    return [...this.workspace(slug), 'projects']
  }

  project(slug: string, key: string) {
    return [...this.projects(slug), key]
  }

  projectMembers(slug: string, key: string, query: string) {
    return [...this.project(slug, key), 'members', query]
  }

  projectGuests(slug: string, key: string) {
    return [...this.project(slug, key), 'guests']
  }

  projectTasks(slug: string, key: string) {
    return [...this.project(slug, key), 'tasks']
  }

  projectTrash(slug: string, key: string) {
    return [...this.projectTasks(slug, key), 'trash']
  }

  projectTaskList(slug: string, key: string, request: object) {
    return [...this.projectTasks(slug, key), 'list', request]
  }

  projectBoard(slug: string, key: string, sprint?: string) {
    const board = [...this.projectTasks(slug, key), 'board']

    if (sprint === undefined) return board

    return [...board, sprint]
  }

  taskFeed(slug: string, key: string, number: number) {
    return [...this.projectTasks(slug, key), number, 'feed']
  }

  taskAttachments(slug: string, key: string, number: number) {
    return [...this.projectTasks(slug, key), number, 'attachments']
  }

  taskLinks(slug: string, key: string, number: number) {
    return [...this.projectTasks(slug, key), number, 'links']
  }

  taskTimeEntries(slug: string, key: string, number: number) {
    return [...this.projectTasks(slug, key), number, 'time-entries']
  }

  projectStatuses(slug: string, key: string) {
    return [...this.project(slug, key), 'statuses']
  }

  projectLabels(slug: string, key: string) {
    return [...this.project(slug, key), 'labels']
  }

  projectTaskTemplates(slug: string, key: string) {
    return [...this.project(slug, key), 'task-templates']
  }

  myTasks(slug: string) {
    return [...this.workspace(slug), 'my-tasks']
  }

  projectSprints(slug: string, key: string) {
    return [...this.project(slug, key), 'sprints']
  }

  projectSprintVelocity(slug: string, key: string) {
    return [...this.projectSprints(slug, key), 'velocity']
  }

  projectSprintBurndown(
    slug: string,
    key: string,
    sprintId: string,
    timeZone: string,
  ) {
    return [...this.projectTasks(slug, key), 'burndown', sprintId, timeZone]
  }

  projectSprintTimeReport(
    slug: string,
    key: string,
    sprintId: string,
    timeZone: string,
  ) {
    return [...this.projectTasks(slug, key), 'time-report', sprintId, timeZone]
  }

  projectTimeReport(slug: string, key: string, from: string, to: string) {
    return [...this.projectTasks(slug, key), 'time-report', from, to]
  }

  projectAnalytics(slug: string, key: string, weeks: number, timeZone: string) {
    return [...this.projectTasks(slug, key), 'analytics', weeks, timeZone]
  }

  projectWorkload(slug: string, key: string, weeks: number, timeZone: string) {
    return [...this.projectTasks(slug, key), 'workload', weeks, timeZone]
  }

  workspaceAudit(slug: string, request: object) {
    return [...this.workspace(slug), 'audit', request]
  }

  fileLinks(slug: string, ids: readonly string[]) {
    return [...this.workspace(slug), 'file-links', ids]
  }

  workspaceSearch(slug: string, searchTerm: string) {
    return [...this.workspace(slug), 'search', searchTerm]
  }

  inviteLink(token: string) {
    return ['invite-link', token]
  }
}

export const API_QUERY_KEYS = new ApiQueryKeys()
