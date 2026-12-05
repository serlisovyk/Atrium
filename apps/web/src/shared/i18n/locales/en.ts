import type { LocaleShape } from '../types'
import type { uk } from './uk'

export const en = {
  shell: {
    nav: {
      overview: 'Overview',
      tasks: 'Tasks',
      planner: 'Planner',
      documents: 'Documents',
      chat: 'Chat',
    },
    soon: 'soon',
    menu: 'Menu',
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
  },
  auth: {
    login: {
      title: 'Log in',
      submit: 'Log in',
      noAccount: 'No account yet?',
      toRegister: 'Register',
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
      showPassword: 'Show',
      hidePassword: 'Hide',
    },
    logout: 'Log out',
    pending: 'Please wait',
    formError: {
      INVALID_CREDENTIALS: 'Wrong email or password',
      TOO_MANY_REQUESTS: 'Too many attempts. Try again later',
      GENERAL: 'Something went wrong. Try again',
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
      WRONG_PASSWORD: 'The current password is wrong',
    },
    form: {
      INVALID_CREDENTIALS: 'Wrong email or password',
      TOO_MANY_REQUESTS: 'Too many attempts. Try again later',
      GENERAL: 'Something went wrong. Try again',
    },
  },
  notFound: {
    title: 'Page not found',
    home: 'Go home',
  },
  overview: {
    title: 'Overview',
    empty: 'Your workspace will appear here',
  },
} as const satisfies LocaleShape<typeof uk>
