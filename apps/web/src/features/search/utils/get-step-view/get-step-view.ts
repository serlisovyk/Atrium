import type {
  SearchGroupLabelKey,
  SearchItem,
  SearchView,
  StepViewInput,
} from '../../types'

const LOADING_VIEW: SearchView = { state: 'loading', groups: [] }

const NONE_VIEW: SearchView = { state: 'none', groups: [] }

const EMPTY_VIEW: SearchView = { state: 'empty', groups: [] }

export function getStepView(input: StepViewInput): SearchView {
  const { targets, term, isPending } = input

  if (isPending) return LOADING_VIEW

  if (targets.length === 0) return NONE_VIEW

  const lowerTerm = term.toLowerCase()

  const found = targets.filter(
    ({ name, code }) =>
      name.toLowerCase().includes(lowerTerm) ||
      code?.toLowerCase().includes(lowerTerm),
  )

  const [first] = found

  if (!first) return EMPTY_VIEW

  const items = found.map((target): SearchItem => {
    return { kind: 'target', id: `target-${target.id}`, target }
  })

  const labelKey: SearchGroupLabelKey =
    first.kind === 'workspace'
      ? 'search.groups.workspaces'
      : 'search.groups.projects'

  return { state: 'list', groups: [{ id: 'targets', labelKey, items }] }
}
