import {
  computePosition,
  platform,
  type ComputePositionConfig,
  type Platform,
} from '@floating-ui/dom'
import { AVAILABLE_HEIGHT_PROPERTY } from '@ui/utils/limit-height/constants'

export const PANEL_WIDTH = 304

const ANCHOR = { x: 800, width: 256, height: 40 }
const WINDOW_WIDTH = 1280

interface Scene {
  anchorTop: number
  windowHeight: number
  contentHeight: number
  maxHeight?: number
}

export function getShownHeight(panel: HTMLElement, scene: Scene) {
  const { contentHeight, maxHeight = contentHeight } = scene

  const naturalHeight = Math.min(contentHeight, maxHeight)
  const available = panel.style.getPropertyValue(AVAILABLE_HEIGHT_PROPERTY)

  if (!available) return naturalHeight

  return Math.max(0, Math.min(naturalHeight, Number.parseFloat(available)))
}

function createPlatform(panel: HTMLElement, scene: Scene): Platform {
  const { anchorTop, windowHeight } = scene

  const getDimensions = () => ({
    width: PANEL_WIDTH,
    height: getShownHeight(panel, scene),
  })

  return {
    ...platform,
    getDimensions,
    getElementRects: () => ({
      reference: { ...ANCHOR, y: anchorTop },
      floating: { x: 0, y: 0, ...getDimensions() },
    }),
    getClippingRect: () => ({
      x: 0,
      y: 0,
      width: WINDOW_WIDTH,
      height: windowHeight,
    }),
  }
}

export async function placePanel(
  panel: HTMLElement,
  options: Partial<ComputePositionConfig>,
  scene: Scene,
) {
  const anchor = document.createElement('button')

  const { y, placement } = await computePosition(anchor, panel, {
    ...options,
    platform: createPlatform(panel, scene),
  })

  panel.dataset.placement = placement

  const height = getShownHeight(panel, scene)

  return { top: y, height, placement }
}
