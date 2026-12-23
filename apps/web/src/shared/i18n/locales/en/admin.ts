import type { LocaleShape } from '../../types'
import type { admin as ukAdmin } from '../uk/admin'

export const admin = {
  audit: {
    title: 'Account log',
  },
  fields: {
    reason: 'Reason',
  },
  ban: {
    submit: 'Ban',
  },
  jobs: {
    title: 'Background jobs',
    loading: 'Loading',
    loadError: 'Could not load the background jobs',
    empty: 'There are no background jobs',
    names: {
      cleanupExpired: 'Cleanup of expired records',
      stopForgottenTimers: 'Stop of forgotten timers',
      trashPurge: 'Purge of the task trash',
      deadlineReminders: 'Deadline reminders',
      removeAbandonedUploads: 'Removal of unfinished uploads',
      removeOrphanedFiles: 'Removal of files that nothing uses',
      dbBackup: 'Backup of the database',
    },
    schedule: {
      daily: 'Every day at {{time}} UTC',
      none: 'No schedule',
    },
    item: {
      schedule: 'Schedule',
      nextRun: 'Next run',
      lastRun: 'Last run',
      done: 'Done',
      failed: 'Failed',
      never: 'Has not run yet',
      none: '—',
      duration: 'Took {{duration}}',
      failedAt: 'Failed {{date}}',
      run: 'Run now',
      runLabel: 'Run now: {{name}}',
      running: 'Running',
      stillRunning: 'Still running',
      refresh: 'Refresh',
      conflict: 'Already running',
      runError: 'Could not start the job. Try again',
    },
    run: {
      title: 'Run the job now?',
      description: 'The job «{{name}}» is queued and runs outside its schedule.',
      confirm: 'Run',
    },
  },
  users: {
    title: 'Users',
    loading: 'Loading',
    loadError: 'Could not load the users',
    empty: 'Nobody found',
    actionError: 'Could not do that. Try again',
    search: {
      label: 'Search',
      submit: 'Find',
    },
    item: {
      registered: 'Registered {{date}}',
      banned: 'Banned',
      bannedAt: '{{date}}',
      reason: 'Reason: {{reason}}',
      ban: 'Ban: {{name}}',
      banShort: 'Ban',
      unban: 'Unban: {{name}}',
      unbanShort: 'Unban',
      resetLink: 'Reset link: {{name}}',
      resetLinkShort: 'Reset link',
    },
    ban: {
      title: 'Ban {{name}}',
    },
    unban: {
      title: 'Unban the account?',
      description: '{{name}} will be able to log in again.',
      confirm: 'Unban',
    },
    resetLink: {
      title: 'Password reset link',
      label: 'Link',
      hint: 'The link is shown once: give it to the account owner now. Valid until {{date}}',
      copy: 'Copy',
      copied: 'Copied',
      copyError: 'Could not copy. Select the link by hand',
      done: 'Done',
    },
  },
} as const satisfies LocaleShape<typeof ukAdmin>
