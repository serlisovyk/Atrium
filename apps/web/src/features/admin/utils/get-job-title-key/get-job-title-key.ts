import { JOB_TITLE_KEYS } from '../../constants'

function isJobName(name: string): name is keyof typeof JOB_TITLE_KEYS {
  return Object.hasOwn(JOB_TITLE_KEYS, name)
}

export function getJobTitleKey(name: string) {
  return isJobName(name) ? JOB_TITLE_KEYS[name] : undefined
}
