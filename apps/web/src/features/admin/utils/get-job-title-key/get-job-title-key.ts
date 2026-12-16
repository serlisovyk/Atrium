import { JOB_TITLE_KEYS } from '../../constants'

export function getJobTitleKey(name: string) {
  return Object.hasOwn(JOB_TITLE_KEYS, name)
    ? JOB_TITLE_KEYS[name as keyof typeof JOB_TITLE_KEYS]
    : undefined
}
