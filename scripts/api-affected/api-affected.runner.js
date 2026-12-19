import { isFullSuiteFile, selectForFile, toPosixPath } from './api-affected.utils.js'
import { ALL_SPECS } from './api-affected.constants.js'

export function selectSpecs(changedFiles, allSpecs) {
  const files = changedFiles.map(toPosixPath)

  if (files.some(isFullSuiteFile)) return ALL_SPECS

  const selected = new Set(files.flatMap((file) => selectForFile(file, allSpecs)))

  return [...selected].sort()
}
