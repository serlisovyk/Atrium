import { FILTER_CHIP_VALUES_MAX } from '../../constants'

export function formatFilterValues(texts: readonly string[]) {
  const shownText = texts.slice(0, FILTER_CHIP_VALUES_MAX).join(', ')

  const restCount = texts.length - FILTER_CHIP_VALUES_MAX

  return restCount > 0 ? `${shownText} +${restCount}` : shownText
}
