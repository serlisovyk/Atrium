import { DEFAULT_TEXT_SIZE, TEXT_SIZE_PERCENT } from '../constants'
import type { AccessibilitySettings } from '../types'

function writeData(name: 'contrast' | 'links' | 'motion', value: string | false) {
  if (value === false) {
    Reflect.deleteProperty(document.documentElement.dataset, name)
    return
  }

  document.documentElement.dataset[name] = value
}

export function applyAccessibility(settings: AccessibilitySettings) {
  const { style } = document.documentElement

  if (settings.textSize === DEFAULT_TEXT_SIZE) {
    style.removeProperty('font-size')
  } else {
    style.fontSize = `${TEXT_SIZE_PERCENT[settings.textSize]}%`
  }

  writeData('contrast', settings.highContrast && 'more')
  writeData('links', settings.underlineLinks && 'underline')
  writeData('motion', settings.reduceMotion && 'reduce')
}
