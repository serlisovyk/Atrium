import { ButtonSection } from '../components/button-section'
import { TextFieldSection } from '../components/text-field-section'
import type { ShowcaseSectionDefinition } from '../types'

export const SHOWCASE_SECTIONS: readonly ShowcaseSectionDefinition[] = [
  { id: 'button', components: ['Button'], Section: ButtonSection },
  { id: 'text-field', components: ['TextField'], Section: TextFieldSection },
]
