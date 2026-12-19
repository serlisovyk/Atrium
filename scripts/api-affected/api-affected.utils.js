import {
  BACKSLASH_PATTERN,
  FULL_SUITE_FILES,
  FULL_SUITE_FOLDERS,
  INTEGRATION_FOLDER,
  INTEGRATION_SPEC_SUFFIX,
  MODULE_PATTERN,
  REALTIME_EVENTS_FOLDER,
  REALTIME_FEATURE,
  SCRIPTS_FOLDER,
  SCRIPTS_SPEC_FOLDER,
} from './api-affected.constants.js'

export function toPosixPath(file) {
  return file.replace(BACKSLASH_PATTERN, '/')
}

export function isFullSuiteFile(file) {
  const isInFolder = FULL_SUITE_FOLDERS.some((folder) => file.startsWith(folder))

  return FULL_SUITE_FILES.includes(file) || isInFolder
}

export function toFeatureStem(feature) {
  if (feature.endsWith('ies')) return `${feature.slice(0, -3)}y`

  return feature.endsWith('s') ? feature.slice(0, -1) : feature
}

function toRealtimeName(spec) {
  return spec.slice(REALTIME_EVENTS_FOLDER.length, -INTEGRATION_SPEC_SUFFIX.length)
}

function isRealtimeOf(spec, feature) {
  if (!spec.startsWith(REALTIME_EVENTS_FOLDER)) return false

  if (feature === REALTIME_FEATURE) return true

  const stem = toFeatureStem(feature)
  const name = toRealtimeName(spec)

  return name === stem || name.startsWith(`${stem}-`) || stem.endsWith(`-${name}`)
}

function isSpecOfFeature(spec, group, feature) {
  const folder = `${INTEGRATION_FOLDER}${group}/${feature}/`
  const file = `${INTEGRATION_FOLDER}${group}/${feature}${INTEGRATION_SPEC_SUFFIX}`

  return spec.startsWith(folder) || spec === file
}

function selectForGroupFile(group, allSpecs) {
  return allSpecs.filter((spec) => spec.startsWith(`${INTEGRATION_FOLDER}${group}/`))
}

function selectForFeature(group, feature, allSpecs) {
  const own = allSpecs.filter((spec) => isSpecOfFeature(spec, group, feature))
  const realtime = allSpecs.filter((spec) => isRealtimeOf(spec, feature))

  if (own.length > 0) return [...own, ...realtime]

  return [...selectForGroupFile(group, allSpecs), ...realtime]
}

export function selectForFile(file, allSpecs) {
  if (allSpecs.includes(file)) return [file]

  if (file.startsWith(SCRIPTS_FOLDER)) {
    return allSpecs.filter((spec) => spec.startsWith(SCRIPTS_SPEC_FOLDER))
  }

  const match = MODULE_PATTERN.exec(file)

  if (!match) return []

  const [, group, rest] = match
  const [feature, ...inner] = rest.split('/')

  if (inner.length === 0) return selectForGroupFile(group, allSpecs)

  return selectForFeature(group, feature, allSpecs)
}
