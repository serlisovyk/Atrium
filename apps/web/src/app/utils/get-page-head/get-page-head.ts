import { APP_NAME } from '@shared/constants'
import { i18n } from '@shared/i18n'
import { TITLE_SEPARATOR } from '../../constants'
import type { PageHeadMatch } from '../../types'

function getFailureTitle(matches: readonly PageHeadMatch[]) {
  if (matches.some(({ status }) => status === 'error')) return i18n.t('titles.error')

  if (matches.some(({ status }) => status === 'notFound')) {
    return i18n.t('titles.notFound')
  }
}

export function getPageHead(
  matches: readonly PageHeadMatch[],
  ...parts: readonly (string | undefined)[]
) {
  const failureTitle = getFailureTitle(matches)
  const titleParts = failureTitle ? [failureTitle] : parts

  const title = [...titleParts, APP_NAME]
    .filter((part) => part !== undefined)
    .join(TITLE_SEPARATOR)

  return { meta: [{ title }] }
}
