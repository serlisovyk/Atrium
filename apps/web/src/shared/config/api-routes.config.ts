class ApiRoutes {
  private readonly AUTH = '/auth'

  readonly LOGIN = `${this.AUTH}/login`
  readonly REGISTER = `${this.AUTH}/register`
  readonly REFRESH = `${this.AUTH}/refresh`
  readonly LOGOUT = `${this.AUTH}/logout`
  readonly ME = `${this.AUTH}/me`

  readonly ADMIN_USERS = '/admin/users'
  readonly ADMIN_AUDIT = '/admin/audit'
  readonly ADMIN_JOBS = '/admin/jobs'

  adminUser(userId: string) {
    return `${this.ADMIN_USERS}/${encodeURIComponent(userId)}`
  }

  banUser(userId: string) {
    return `${this.adminUser(userId)}/ban`
  }

  unbanUser(userId: string) {
    return `${this.adminUser(userId)}/unban`
  }

  resetLink(userId: string) {
    return `${this.adminUser(userId)}/reset-link`
  }

  adminJobRun(name: string) {
    return `${this.ADMIN_JOBS}/${encodeURIComponent(name)}/run`
  }

  readonly FILES = '/files'

  fileConfirm(fileId: string) {
    return `${this.FILES}/${encodeURIComponent(fileId)}/confirm`
  }

  readonly ACCOUNT = '/account'

  readonly AVATAR = `${this.ACCOUNT}/avatar`

  readonly PASSWORD = `${this.ACCOUNT}/password`
  readonly LOGOUT_ALL = `${this.ACCOUNT}/logout-all`
  readonly ACCESS_TOKENS = `${this.ACCOUNT}/access-tokens`

  accessToken(tokenId: string) {
    return `${this.ACCESS_TOKENS}/${encodeURIComponent(tokenId)}`
  }

  passwordReset(token: string) {
    return `/password-reset/${encodeURIComponent(token)}`
  }

  readonly NOTIFICATION_PREFERENCES = `${this.ACCOUNT}/notification-preferences`

  readonly NOTIFICATIONS = '/notifications'
  readonly NOTIFICATIONS_UNREAD_COUNT = `${this.NOTIFICATIONS}/unread-count`
  readonly NOTIFICATIONS_READ_ALL = `${this.NOTIFICATIONS}/read-all`

  notificationRead(notificationId: string) {
    return `${this.NOTIFICATIONS}/${encodeURIComponent(notificationId)}/read`
  }

  readonly SAVED = '/saved'

  savedTask(taskId: string) {
    return `${this.SAVED}/tasks/${encodeURIComponent(taskId)}`
  }

  savedProject(projectId: string) {
    return `${this.SAVED}/projects/${encodeURIComponent(projectId)}`
  }

  readonly TIMER = '/timer'
  readonly TIMER_STOP = `${this.TIMER}/stop`

  readonly WORKSPACES = '/workspaces'

  workspace(slug: string) {
    return `${this.WORKSPACES}/${encodeURIComponent(slug)}`
  }

  workspaceIcon(slug: string) {
    return `${this.workspace(slug)}/icon`
  }

  transfer(slug: string) {
    return `${this.workspace(slug)}/transfer`
  }

  members(slug: string) {
    return `${this.workspace(slug)}/members`
  }

  member(slug: string, userId: string) {
    return `${this.members(slug)}/${encodeURIComponent(userId)}`
  }

  invites(slug: string) {
    return `${this.workspace(slug)}/invites`
  }

  invite(slug: string, inviteId: string) {
    return `${this.invites(slug)}/${encodeURIComponent(inviteId)}`
  }

  projects(slug: string) {
    return `${this.workspace(slug)}/projects`
  }

  project(slug: string, key: string) {
    return `${this.projects(slug)}/${encodeURIComponent(key)}`
  }

  sampleProject(slug: string) {
    return `${this.projects(slug)}/sample`
  }

  archiveProject(slug: string, key: string) {
    return `${this.project(slug, key)}/archive`
  }

  restoreProject(slug: string, key: string) {
    return `${this.project(slug, key)}/restore`
  }

  projectIcon(slug: string, key: string) {
    return `${this.project(slug, key)}/icon`
  }

  projectMembers(slug: string, key: string) {
    return `${this.project(slug, key)}/members`
  }

  projectGuests(slug: string, key: string) {
    return `${this.project(slug, key)}/guests`
  }

  projectGuest(slug: string, key: string, userId: string) {
    return `${this.projectGuests(slug, key)}/${encodeURIComponent(userId)}`
  }

  projectTasks(slug: string, key: string) {
    return `${this.project(slug, key)}/tasks`
  }

  projectTask(slug: string, key: string, number: number) {
    return `${this.projectTasks(slug, key)}/${number}`
  }

  projectTaskWatch(slug: string, key: string, number: number) {
    return `${this.projectTask(slug, key, number)}/watch`
  }

  projectTaskRestore(slug: string, key: string, number: number) {
    return `${this.projectTask(slug, key, number)}/restore`
  }

  projectTrash(slug: string, key: string) {
    return `${this.project(slug, key)}/trash`
  }

  projectTrashTask(slug: string, key: string, number: number) {
    return `${this.projectTrash(slug, key)}/${number}`
  }

  projectTaskMove(slug: string, key: string, number: number) {
    return `${this.projectTask(slug, key, number)}/move`
  }

  projectTaskFeed(slug: string, key: string, number: number) {
    return `${this.projectTask(slug, key, number)}/feed`
  }

  projectTaskAttachments(slug: string, key: string, number: number) {
    return `${this.projectTask(slug, key, number)}/attachments`
  }

  projectTaskAttachment(
    slug: string,
    key: string,
    number: number,
    attachmentId: string,
  ) {
    const attachments = this.projectTaskAttachments(slug, key, number)

    return `${attachments}/${encodeURIComponent(attachmentId)}`
  }

  projectTaskLinks(slug: string, key: string, number: number) {
    return `${this.projectTask(slug, key, number)}/links`
  }

  projectTaskLink(slug: string, key: string, number: number, linkId: string) {
    return `${this.projectTaskLinks(slug, key, number)}/${encodeURIComponent(linkId)}`
  }

  projectTaskComments(slug: string, key: string, number: number) {
    return `${this.projectTask(slug, key, number)}/comments`
  }

  projectTaskComment(slug: string, key: string, number: number, commentId: string) {
    return `${this.projectTaskComments(slug, key, number)}/${encodeURIComponent(commentId)}`
  }

  projectTaskTimer(slug: string, key: string, number: number) {
    return `${this.projectTask(slug, key, number)}/timer`
  }

  projectTaskTimeEntries(slug: string, key: string, number: number) {
    return `${this.projectTask(slug, key, number)}/time-entries`
  }

  projectTaskTimeEntry(slug: string, key: string, number: number, entryId: string) {
    return `${this.projectTaskTimeEntries(slug, key, number)}/${encodeURIComponent(entryId)}`
  }

  projectBoard(slug: string, key: string) {
    return `${this.project(slug, key)}/board`
  }

  projectStatuses(slug: string, key: string) {
    return `${this.project(slug, key)}/statuses`
  }

  projectStatus(slug: string, key: string, statusId: string) {
    return `${this.projectStatuses(slug, key)}/${encodeURIComponent(statusId)}`
  }

  projectStatusPosition(slug: string, key: string, statusId: string) {
    return `${this.projectStatus(slug, key, statusId)}/position`
  }

  projectLabels(slug: string, key: string) {
    return `${this.project(slug, key)}/labels`
  }

  projectLabel(slug: string, key: string, labelId: string) {
    return `${this.projectLabels(slug, key)}/${encodeURIComponent(labelId)}`
  }

  projectTaskTemplates(slug: string, key: string) {
    return `${this.project(slug, key)}/task-templates`
  }

  projectTaskTemplate(slug: string, key: string, templateId: string) {
    return `${this.projectTaskTemplates(slug, key)}/${encodeURIComponent(templateId)}`
  }

  projectTaskTemplateTasks(slug: string, key: string, templateId: string) {
    return `${this.projectTaskTemplate(slug, key, templateId)}/tasks`
  }

  myTasks(slug: string) {
    return `${this.workspace(slug)}/my-tasks`
  }

  projectSprints(slug: string, key: string) {
    return `${this.project(slug, key)}/sprints`
  }

  projectSprint(slug: string, key: string, sprintId: string) {
    return `${this.projectSprints(slug, key)}/${encodeURIComponent(sprintId)}`
  }

  projectSprintStart(slug: string, key: string, sprintId: string) {
    return `${this.projectSprint(slug, key, sprintId)}/start`
  }

  projectSprintComplete(slug: string, key: string, sprintId: string) {
    return `${this.projectSprint(slug, key, sprintId)}/complete`
  }

  projectSprintVelocity(slug: string, key: string) {
    return `${this.projectSprints(slug, key)}/velocity`
  }

  projectSprintBurndown(slug: string, key: string, sprintId: string) {
    return `${this.projectSprint(slug, key, sprintId)}/burndown`
  }

  projectSprintTimeReport(slug: string, key: string, sprintId: string) {
    return `${this.projectSprint(slug, key, sprintId)}/time-report`
  }

  projectTimeReport(slug: string, key: string) {
    return `${this.project(slug, key)}/time-report`
  }

  projectAnalytics(slug: string, key: string) {
    return `${this.project(slug, key)}/analytics`
  }

  projectWorkload(slug: string, key: string) {
    return `${this.projectAnalytics(slug, key)}/workload`
  }

  workspaceAudit(slug: string) {
    return `${this.workspace(slug)}/audit`
  }

  workspaceFiles(slug: string) {
    return `${this.workspace(slug)}/files`
  }

  workspaceFileConfirm(slug: string, fileId: string) {
    return `${this.workspaceFiles(slug)}/${encodeURIComponent(fileId)}/confirm`
  }

  workspaceFileLinks(slug: string) {
    return `${this.workspaceFiles(slug)}/links`
  }

  workspaceSearch(slug: string) {
    return `${this.workspace(slug)}/search`
  }

  inviteLink(token: string) {
    return `/invites/${encodeURIComponent(token)}`
  }

  acceptInvite(token: string) {
    return `${this.inviteLink(token)}/accept`
  }

  ownMember(slug: string) {
    return `${this.members(slug)}/me`
  }
}

export const API_ROUTES = new ApiRoutes()
