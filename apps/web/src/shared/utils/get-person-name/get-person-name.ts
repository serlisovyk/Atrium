import type { TFunction } from 'i18next'

export function getPersonName(name: string | null | undefined, t: TFunction) {
  return name ?? t('common.deletedUser')
}
