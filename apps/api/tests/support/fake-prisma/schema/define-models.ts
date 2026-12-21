import type { ModelConfig } from '../engine/types'

export function defineModels<Models extends Record<string, ModelConfig>>(
  models: Models,
) {
  return models
}
