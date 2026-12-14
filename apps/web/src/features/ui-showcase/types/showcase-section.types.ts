import type { ComponentType } from 'react'

export interface ShowcaseSectionDefinition {
  id: string
  components: readonly string[]
  Section: ComponentType
}
