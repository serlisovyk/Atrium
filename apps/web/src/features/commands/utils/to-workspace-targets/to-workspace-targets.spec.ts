import { expect, test } from 'vitest'
import { WORKSPACE } from '@features/workspaces/testing'
import { toWorkspaceTargets } from './to-workspace-targets'

test('toWorkspaceTargets names a workspace by its slug and name', () => {
  expect(toWorkspaceTargets([WORKSPACE])).toEqual([
    {
      id: WORKSPACE.slug,
      kind: 'workspace',
      name: WORKSPACE.name,
      iconUrl: null,
      isArchived: false,
    },
  ])
})
