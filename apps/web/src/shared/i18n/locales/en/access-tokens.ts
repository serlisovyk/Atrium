import type { LocaleShape } from '../../types'
import type { accessTokens as ukAccessTokens } from '../uk/access-tokens'

export const accessTokens = {
  title: 'Access tokens',
  intro:
    'A personal token connects an AI client (Claude Desktop, Claude Code, Cursor) to your account. It works on the MCP address only and never gives more than your role.',
  list: {
    title: 'Tokens',
    loading: 'Loading the tokens',
    loadError: 'Could not load the tokens',
    empty: {
      title: 'No tokens yet',
      description: 'Create a token to connect an AI client to Atrium.',
    },
  },
  row: {
    prefix: 'Token start',
    noExpiry: 'No expiry',
    expiresAt: 'Valid until {{date}}',
    expiredAt: 'Expired {{date}}',
    lastUsed: 'Last used {{date}}',
    neverUsed: 'Never used',
    revoked: 'Revoked',
    expired: 'Expired',
  },
  scopes: {
    accountRead: 'Account · read',
    accountWrite: 'Account · write',
    workspacesRead: 'Workspaces · read',
    workspacesWrite: 'Workspaces · write',
    membersRead: 'Members · read',
    membersWrite: 'Members · write',
    projectsRead: 'Projects · read',
    projectsWrite: 'Projects · write',
    tasksRead: 'Tasks · read',
    tasksWrite: 'Tasks · write',
  },
  create: {
    label: 'Create a token',
    title: 'New token',
    submit: 'Create',
  },
  fields: {
    name: 'Name',
    scopes: 'Access (write includes read)',
    expiry: 'Expiry',
    expiresOn: 'End date',
  },
  options: {
    account: 'Account',
    workspaces: 'Workspaces',
    members: 'Members',
    projects: 'Projects',
    tasks: 'Tasks',
    read: 'Read',
    write: 'Write',
    expiryNone: 'No expiry',
    expiryDays30: '30 days',
    expiryDays90: '90 days',
    expiryCustom: 'Custom date',
  },
  secret: {
    label: 'Your token',
    warning:
      'The token is shown only once. Copy it now: it will not be visible later.',
    copy: 'Copy',
    copied: 'Copied',
    copyError: 'Could not copy. Select the token and copy it by hand',
    done: 'Done',
  },
  revoke: {
    action: 'Revoke the token {{name}}',
    title: 'Revoke the token?',
    description:
      'The token "{{name}}" will stop working at once. This cannot be undone.',
    confirm: 'Revoke',
    error: 'Could not revoke the token',
  },
  guide: {
    title: 'Connecting',
    description:
      'Put the address of the MCP server and the token into the settings of the AI client: the token goes into the Authorization header.',
    address: 'MCP server address',
    config: 'A config example for Claude Desktop and Claude Code',
  },
} as const satisfies LocaleShape<typeof ukAccessTokens>
