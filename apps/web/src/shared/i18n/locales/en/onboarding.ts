import type { LocaleShape } from '../../types'
import type { onboarding as ukOnboarding } from '../uk/onboarding'

export const onboarding = {
  title: 'First steps',
  description: 'The steps tick themselves as soon as the workspace has the data.',
  steps: {
    project: 'Create a project',
    task: 'Create a task',
    invite: 'Invite a member',
  },
  done: 'done',
  hide: 'Hide',
} as const satisfies LocaleShape<typeof ukOnboarding>
