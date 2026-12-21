import type { LocaleShape } from '../../types'
import type { notifications as ukNotifications } from '../uk/notifications'

export const notifications = {
  title: 'Notifications',
  loading: 'Loading notifications',
  loadError: 'Could not load the notifications',
  empty: 'No notifications',
  showMore: 'Show more',
  markAll: 'Mark all as read',
  markAllError: 'Could not mark the notifications',
  unread: 'Unread',
  missing: '—',
  bell: {
    label: 'Notifications',
    unread_one: 'Notifications, {{count}} unread',
    unread_few: 'Notifications, {{count}} unread',
    unread_many: 'Notifications, {{count}} unread',
    unread_other: 'Notifications, {{count}} unread',
  },
  types: {
    task_assigned: 'You were assigned to {{task}}',
    task_status_changed: 'The status of {{task}} changed',
    task_commented: 'New comment on {{task}}',
    comment_mention: 'You were mentioned in {{task}}',
    task_due_soon: 'The due date of {{task}} is tomorrow',
    task_overdue: 'The due date of {{task}} has passed',
    project_guest_added: 'You were added as a guest to the project {{project}}',
    invite_accepted: 'An invite to the workspace {{workspace}} was accepted',
    unknown: 'New notification',
  },
  collapsed: {
    task_assigned_one: 'You were assigned to {{task}} ({{count}} time)',
    task_assigned_few: 'You were assigned to {{task}} ({{count}} times)',
    task_assigned_many: 'You were assigned to {{task}} ({{count}} times)',
    task_assigned_other: 'You were assigned to {{task}} ({{count}} times)',
    task_status_changed_one: '{{count}} status change on {{task}}',
    task_status_changed_few: '{{count}} status changes on {{task}}',
    task_status_changed_many: '{{count}} status changes on {{task}}',
    task_status_changed_other: '{{count}} status changes on {{task}}',
    task_commented_one: '{{count}} new comment on {{task}}',
    task_commented_few: '{{count}} new comments on {{task}}',
    task_commented_many: '{{count}} new comments on {{task}}',
    task_commented_other: '{{count}} new comments on {{task}}',
    comment_mention_one: 'You were mentioned in {{task}} ({{count}} time)',
    comment_mention_few: 'You were mentioned in {{task}} ({{count}} times)',
    comment_mention_many: 'You were mentioned in {{task}} ({{count}} times)',
    comment_mention_other: 'You were mentioned in {{task}} ({{count}} times)',
  },
  settings: {
    loading: 'Loading the notification settings',
    loadError: 'Could not load the notification settings',
    saveError: 'Could not save the setting',
    groups: {
      tasks: 'Tasks',
      mentions: 'Mentions',
      access: 'Access',
      admin: 'For administrators',
    },
    types: {
      task_assigned: {
        label: 'Assignment',
        hint: 'When you are assigned to a task',
      },
      task_status_changed: {
        label: 'Status change',
        hint: 'When the status of a task you watch changes',
      },
      task_commented: {
        label: 'New comment',
        hint: 'When a task you watch gets a comment',
      },
      comment_mention: {
        label: 'Mention in a comment',
        hint: 'When you are mentioned in a comment with @',
      },
      task_due_soon: {
        label: 'Due tomorrow',
        hint: 'When the due date of your task is tomorrow',
      },
      task_overdue: {
        label: 'Overdue',
        hint: 'When the due date of your task has passed and it is not finished',
      },
      project_guest_added: {
        label: 'Added as a project guest',
        hint: 'When you are added to a project as a guest',
      },
      invite_accepted: {
        label: 'Accepted invite',
        hint: 'When someone accepts an invite to your workspace',
      },
    },
  },
} as const satisfies LocaleShape<typeof ukNotifications>
