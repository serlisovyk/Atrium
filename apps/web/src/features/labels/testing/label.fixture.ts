import type { Label } from '@atrium/shared'

export const BUG_LABEL: Label = {
  id: 'c0000000-0000-4000-8000-000000000001',
  name: 'bug',
  color: 'red',
}

export const DOCS_LABEL: Label = {
  id: 'c0000000-0000-4000-8000-000000000002',
  name: 'docs',
  color: 'blue',
}

export const DESIGN_LABEL: Label = {
  id: 'c0000000-0000-4000-8000-000000000003',
  name: 'design',
  color: 'purple',
}

export const LABELS: readonly Label[] = [BUG_LABEL, DESIGN_LABEL, DOCS_LABEL]
