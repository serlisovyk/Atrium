import type { LocaleShape } from '../types'
import type { uk } from './uk'

export const en = {
  common: {
    cancel: 'Cancel',
    retry: 'Try again',
    pager: {
      label: 'Pages',
      previous: 'Previous',
      next: 'Next',
      status: 'Page {{page}} of {{total}}',
    },
  },
  shell: {
    nav: {
      overview: 'Overview',
      projects: 'Projects',
      planner: 'Planner',
      documents: 'Documents',
      chat: 'Chat',
      members: 'Members',
      settings: 'Settings',
      log: 'Audit log',
      general: 'General',
      security: 'Security',
      shortcuts: 'Keyboard shortcuts',
      adminUsers: 'Users',
      adminAudit: 'Account log',
    },
    sidebar: {
      collapse: 'Collapse sidebar',
      expand: 'Expand sidebar',
    },
    soon: 'soon',
    menu: 'Menu',
    close: 'Close',
  },
  shortcuts: {
    title: 'Keyboard shortcuts',
    workspaceOnly: 'In a workspace',
    groups: {
      navigation: 'Navigation',
      interface: 'Interface',
    },
    actions: {
      toggleSidebar: 'Collapse or expand the sidebar',
      openShortcuts: 'Show the keyboard shortcuts',
    },
  },
  preferences: {
    theme: {
      label: 'Theme',
      system: 'System',
      light: 'Light',
      dark: 'Dark',
    },
    language: {
      label: 'Language',
      uk: 'Українська',
      en: 'English',
    },
    section: {
      title: 'Language and theme',
      hint: 'Your choice is kept on the account and applies on every device.',
    },
  },
  account: {
    loading: 'Loading',
    loadError: 'Could not load the profile',
    profile: {
      title: 'Profile',
      submit: 'Save',
    },
    password: {
      title: 'Password',
      submit: 'Change password',
      changed: 'Password changed. Your other devices were logged out.',
    },
    fields: {
      name: 'Name',
      currentPassword: 'Current password',
      newPassword: 'New password',
      confirmPassword: 'Repeat the new password',
    },
  },
  auth: {
    login: {
      title: 'Log in',
      submit: 'Log in',
      noAccount: 'No account yet?',
      toRegister: 'Register',
      resetDone: 'The password is changed. Log in with the new one.',
    },
    register: {
      title: 'Create an account',
      submit: 'Register',
      hasAccount: 'Already have an account?',
      toLogin: 'Log in',
      passwordHint: 'At least {{min}} characters',
    },
    fields: {
      name: 'Name',
      email: 'Email',
      password: 'Password',
    },
    rememberedPassword: 'Remembered the password?',
    logout: 'Log out',
    sessions: {
      title: 'Sessions',
      hint: 'Log out on this device or end the sessions on all of them.',
      logoutAll: 'Log out on all devices',
      dialogTitle: 'Log out on all devices?',
      question:
        'You will be logged out everywhere and will need to log in again on each device.',
      confirm: 'Log out',
      cancel: 'Cancel',
    },
  },
  passwordReset: {
    title: 'New password',
    submit: 'Save password',
    loading: 'Checking the link',
    loadError: 'Could not check the link',
    fields: {
      password: 'New password',
      confirmPassword: 'Repeat the new password',
    },
  },
  roles: {
    owner: 'Owner',
    admin: 'Admin',
    member: 'Member',
    guest: 'Guest',
  },
  members: {
    title: 'Members',
    loading: 'Loading',
    loadError: 'Could not load the members',
    all: 'All members',
    total: 'Members: {{count}}',
    empty: 'There are no members',
    actionError: 'Could not do that. Try again',
    changeRole: 'Change role: {{name}}',
    remove: {
      label: 'Remove: {{name}}',
      title: 'Remove the member?',
      description: '{{name}} will lose access to the workspace.',
      confirm: 'Remove',
    },
    transfer: {
      sectionTitle: 'Ownership transfer',
      hint: 'The new owner runs the workspace and you become an admin.',
      label: 'Transfer ownership',
      title: 'Who gets the ownership?',
      legend: 'New owner',
      empty: 'There is nobody to choose',
      submit: 'Transfer',
    },
    leave: {
      label: 'Leave the workspace',
      title: 'Leave the workspace?',
      description: 'You will lose access to the workspace "{{name}}".',
      confirm: 'Leave',
    },
  },
  invites: {
    title: 'Active invites',
    loading: 'Loading',
    loadError: 'Could not load the invites',
    empty: 'There are no active invites',
    actionError: 'Could not do that. Try again',
    item: {
      expires: 'Valid until {{date}}',
      uses: 'Uses: {{count}} of {{max}}',
      usesUnlimited: 'Uses: {{count}} (unlimited)',
      author: 'Created by {{name}}',
    },
    revoke: {
      label: 'Revoke: {{role}}',
      title: 'Revoke the invite?',
      description:
        'The link will stop working: nobody can join the workspace with it anymore.',
      confirm: 'Revoke',
    },
    open: 'Invite',
    overview: {
      title: 'Invites',
      active: 'Active links: {{count}}',
      manage: 'Manage invites',
    },
    dialog: {
      title: 'Invite to the workspace',
    },
    create: {
      submit: 'Create',
    },
    link: {
      label: 'Link',
      hint: 'The link is shown only once. Copy it now.',
      copy: 'Copy',
      copied: 'Copied',
      copyError: 'Could not copy. Select the link by hand',
      done: 'Done',
    },
    fields: {
      role: 'Role',
      expiresInDays: 'Valid for',
      maxUses: 'Uses',
    },
    options: {
      expiresInDays: {
        '1': '1 day',
        '7': '7 days',
        '30': '30 days',
      },
      maxUses: {
        single: 'Single use',
        unlimited: 'Unlimited',
      },
    },
  },
  admin: {
    audit: {
      title: 'Account log',
    },
    fields: {
      reason: 'Reason',
    },
    ban: {
      submit: 'Ban',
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
  },
  audit: {
    title: 'Audit log',
    loading: 'Loading',
    loadError: 'Could not load the log',
    empty: 'No events yet',
    recent: {
      title: 'Recent events',
      all: 'Full log',
    },
    deletedAccount: 'Deleted account',
    missing: '—',
    events: {
      workspace_created: 'Created the workspace “{{name}}” ({{slug}})',
      workspace_renamed: 'Renamed the workspace: “{{from}}” → “{{to}}”',
      workspace_slug_changed: 'Changed the workspace address: {{from}} → {{to}}',
      workspace_deleted: 'Deleted the workspace “{{name}}” ({{slug}})',
      ownership_transferred: 'Transferred ownership to {{target}}',
      invite_created: 'Created an invite (role: {{role}})',
      invite_revoked: 'Revoked an invite (role: {{role}})',
      invite_used: 'Joined with an invite (role: {{role}})',
      member_role_changed:
        'Changed the role of {{target}}: {{fromRole}} → {{toRole}}',
      member_removed: 'Removed the member {{target}}',
      member_left: 'Left the workspace',
      project_created: 'Created the project {{name}}',
      project_guest_added: 'Added the guest {{target}} to the project {{name}}',
      project_guest_removed:
        'Removed the guest {{target}} from the project {{name}}',
      project_renamed: 'Renamed the project: “{{from}}” → “{{to}}”',
      project_archived: 'Archived the project {{name}}',
      project_restored: 'Restored the project {{name}}',
      project_deleted: 'Deleted the project {{name}}',
      password_changed: 'Changed the password',
      logged_out_everywhere: 'Logged out on all devices',
      reset_link_created: 'Created a password reset link for {{target}}',
      password_reset: 'Reset the password with a link',
      account_banned: 'Banned the account {{target}}. Reason: {{reason}}',
      account_unbanned: 'Unbanned the account {{target}}',
    },
  },
  workspaces: {
    lost: 'You are no longer in this workspace',
    switcher: {
      label: 'Workspaces',
      create: 'Create workspace',
    },
    summary: {
      role: 'Your role',
    },
    create: {
      title: 'Create your workspace',
      description:
        'A workspace is where your team keeps projects, tasks and documents.',
      accountLink: 'Account settings',
      submit: 'Create',
    },
    settings: {
      title: 'Settings',
    },
    update: {
      title: 'Name and address',
      submit: 'Save',
    },
    delete: {
      sectionTitle: 'Delete the workspace',
      hint: 'The workspace and all its data will be deleted for good.',
      label: 'Delete workspace',
      title: 'Delete the workspace?',
      description:
        'The workspace "{{name}}" and all its data will be deleted for good. To confirm, type its name.',
      submit: 'Delete',
    },
    fields: {
      name: 'Name',
      slug: 'Address',
      confirmName: 'Workspace name',
    },
  },
  projects: {
    title: 'Projects',
    archive: 'Archive',
    back: 'All projects',
    loading: 'Loading projects',
    loadError: 'Could not load the projects',
    empty: {
      title: 'No projects yet',
      manager: 'Create the first project to keep its tasks.',
      member: 'Owners and admins create projects.',
    },
    create: {
      title: 'Create a project',
      submit: 'Create',
      keyHint: "Latin letters, at least {{min}}. It can't be changed later.",
    },
    fields: {
      name: 'Name',
      key: 'Key',
      description: 'Description',
      confirmKey: 'Project key',
    },
    page: {
      empty: 'Tasks will appear here',
    },
    archivedBanner: 'Archived, read-only',
    settings: {
      title: 'Project settings',
    },
    update: {
      title: 'General',
      submit: 'Save',
    },
    archiveSection: {
      title: 'Archive and deletion',
      archive: 'Archive the project',
      archiveHint:
        'The project becomes read-only and leaves the sidebar. You can restore it.',
      restore: 'Restore the project',
      restoreHint: 'The project becomes active again and returns to the sidebar.',
    },
    delete: {
      hint: 'The project and all its tasks will be deleted for good.',
      label: 'Delete project',
      title: 'Delete the project?',
      description:
        'The project "{{name}}" and all its tasks will be deleted for good. To confirm, type its key.',
      submit: 'Delete',
    },
  },
  forms: {
    pending: 'Please wait',
    showPassword: 'Show',
    hidePassword: 'Hide',
  },
  errors: {
    field: {
      REQUIRED: 'This field is required',
      TOO_SHORT: 'The value is too short',
      TOO_LONG: 'The value is too long',
      INVALID_EMAIL: 'Enter a valid email address',
      INVALID: 'The value is not valid',
      EMAIL_TAKEN: 'This email is already registered',
      SLUG_TAKEN: 'This address is already taken',
      KEY_TAKEN: 'This key is already taken',
      WRONG_PASSWORD: 'The current password is wrong',
      MISMATCH: 'The passwords do not match',
    },
    form: {
      INVALID_CREDENTIALS: 'Wrong email or password',
      TOO_MANY_REQUESTS: 'Too many attempts. Try again later',
      PROJECT_ARCHIVED: 'The project is archived: restore it to change it',
      NOT_A_GUEST: 'This member is no longer a guest',
      GENERAL: 'Something went wrong. Try again',
    },
  },
  invite: {
    title: 'Invitation to a workspace',
    loading: 'Checking the link',
    loadError: 'Could not check the link',
    role: 'Your role: {{role}}',
    join: 'Join',
    joinError: 'Could not join. Try again',
    guestHint: 'Log in or register to join',
  },
  invalidLink: {
    title: 'This link is not valid',
    text: 'It has expired, has been used or contains a mistake. Ask for a new one.',
  },
  notFound: {
    title: 'Page not found',
    home: 'Go home',
  },
  overview: {
    title: 'Overview',
  },
} as const satisfies LocaleShape<typeof uk>
