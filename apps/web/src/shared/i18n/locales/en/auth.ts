import type { LocaleShape } from '../../types'
import type { auth as ukAuth } from '../uk/auth'

export const auth = {
  login: {
    title: 'Log in',
    submit: 'Log in',
    noAccount: 'No account yet?',
    toRegister: 'Register',
    accountDeleted: 'The account is deleted.',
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
  deleteAccount: {
    title: 'Delete account',
    removed:
      'Your account and the workspaces where you are alone are deleted, with everything in them. They cannot be restored.',
    kept: 'Tasks and comments in shared workspaces stay, signed “Deleted user”.',
    serverAdmin:
      'You are a server admin, so the account cannot be deleted. Your email has to leave the list of server admins first.',
    open: 'Delete account',
    dialogTitle: 'Delete the account?',
    warning: 'This cannot be undone. Enter your password to confirm.',
    submit: 'Delete for good',
    ownedWorkspaces: 'Your workspaces with other people',
    fields: {
      currentPassword: 'Current password',
    },
  },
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
} as const satisfies LocaleShape<typeof ukAuth>
