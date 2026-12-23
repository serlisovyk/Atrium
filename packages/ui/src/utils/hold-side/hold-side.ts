import type { Middleware } from '@floating-ui/dom'
import { AVAILABLE_HEIGHT_PROPERTY } from '@ui/utils/limit-height/constants'

export function holdSide(): Middleware {
  return {
    name: 'holdSide',
    fn({ elements, middlewareData }) {
      if (middlewareData.holdSide) return {}

      const { dataset, scrollTop, style } = elements.floating
      const isAbove = dataset.placement?.startsWith('top')

      style.removeProperty(AVAILABLE_HEIGHT_PROPERTY)

      return {
        data: { scrollTop },
        reset: {
          placement: isAbove ? 'top-start' : 'bottom-start',
          rects: true,
        },
      }
    },
  }
}
