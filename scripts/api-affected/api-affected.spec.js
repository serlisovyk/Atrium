import { describe, expect, it } from 'vitest'
import { ALL_SPECS } from './api-affected.constants.js'
import { selectSpecs } from './api-affected.runner.js'

const INTEGRATION = 'apps/api/tests/integration'

const ALL = [
  `${INTEGRATION}/email-domains.integration.spec.ts`,
  `${INTEGRATION}/identity/account.integration.spec.ts`,
  `${INTEGRATION}/identity/auth/register-login.integration.spec.ts`,
  `${INTEGRATION}/identity/auth/rate-limits.integration.spec.ts`,
  `${INTEGRATION}/identity/password-reset.integration.spec.ts`,
  `${INTEGRATION}/platform/realtime.integration.spec.ts`,
  `${INTEGRATION}/platform/realtime-events/label.integration.spec.ts`,
  `${INTEGRATION}/platform/realtime-events/presence.integration.spec.ts`,
  `${INTEGRATION}/platform/realtime-events/project.integration.spec.ts`,
  `${INTEGRATION}/platform/realtime-events/session-end.integration.spec.ts`,
  `${INTEGRATION}/platform/realtime-events/task.integration.spec.ts`,
  `${INTEGRATION}/platform/realtime-events/task-link.integration.spec.ts`,
  `${INTEGRATION}/platform/realtime-events/task-template.integration.spec.ts`,
  `${INTEGRATION}/platform/realtime-events/timer.integration.spec.ts`,
  `${INTEGRATION}/platform/realtime-events/time-entry.integration.spec.ts`,
  `${INTEGRATION}/scripts/maintenance-run.integration.spec.ts`,
  `${INTEGRATION}/tracker/labels.integration.spec.ts`,
  `${INTEGRATION}/tracker/projects/guests.integration.spec.ts`,
  `${INTEGRATION}/tracker/projects/projects.integration.spec.ts`,
  `${INTEGRATION}/tracker/projects/sample.integration.spec.ts`,
  `${INTEGRATION}/tracker/task-templates.integration.spec.ts`,
  `${INTEGRATION}/tracker/tasks/tasks.integration.spec.ts`,
  `${INTEGRATION}/tracker/tasks/timer.integration.spec.ts`,
  `${INTEGRATION}/tracker/tasks/time-entries.integration.spec.ts`,
  `${INTEGRATION}/workspaces/members.integration.spec.ts`,
]

const select = (...changed) => selectSpecs(changed, ALL)

describe('selectSpecs: the full suite', () => {
  it.each([
    'apps/api/src/common/config/env.ts',
    'apps/api/src/shared/utils/date.utils.ts',
    'apps/api/src/app.module.ts',
    'apps/api/src/app.constants.ts',
    'apps/api/src/main.ts',
    'apps/api/prisma/schema.prisma',
    'apps/api/prisma/migrations/20261219_x/migration.sql',
    'apps/api/tests/support/seed.ts',
    'apps/api/vitest.config.mts',
    'apps/api/package.json',
    'packages/shared/src/tracker/label.schema.ts',
    'pnpm-lock.yaml',
  ])('%s', (file) => {
    expect(select(file)).toBe(ALL_SPECS)
  })

  it('wins over the specs of a module changed beside it', () => {
    expect(
      select(
        'apps/api/src/modules/tracker/labels/labels.service.ts',
        'pnpm-lock.yaml',
      ),
    ).toBe(ALL_SPECS)
  })

  it('does not take a path that only starts like a full-suite folder', () => {
    expect(
      select('apps/api/src/common-x/a.ts', 'apps/api/src/application.ts'),
    ).toEqual([])
  })
})

describe('selectSpecs: a feature of a group', () => {
  it('takes the single-file spec and the realtime spec of the feature', () => {
    expect(select('apps/api/src/modules/tracker/labels/labels.service.ts')).toEqual([
      `${INTEGRATION}/platform/realtime-events/label.integration.spec.ts`,
      `${INTEGRATION}/tracker/labels.integration.spec.ts`,
    ])
  })

  it('takes the folder of the feature', () => {
    expect(
      select('apps/api/src/modules/tracker/projects/projects.controller.ts'),
    ).toEqual([
      `${INTEGRATION}/platform/realtime-events/project.integration.spec.ts`,
      `${INTEGRATION}/tracker/projects/guests.integration.spec.ts`,
      `${INTEGRATION}/tracker/projects/projects.integration.spec.ts`,
      `${INTEGRATION}/tracker/projects/sample.integration.spec.ts`,
    ])
  })

  it('matches the realtime specs of a plural feature by its stem', () => {
    expect(select('apps/api/src/modules/tracker/task-templates/a.ts')).toEqual([
      `${INTEGRATION}/platform/realtime-events/task-template.integration.spec.ts`,
      `${INTEGRATION}/tracker/task-templates.integration.spec.ts`,
    ])
    expect(select('apps/api/src/modules/tracker/tasks/a.ts')).toEqual([
      `${INTEGRATION}/platform/realtime-events/task-link.integration.spec.ts`,
      `${INTEGRATION}/platform/realtime-events/task-template.integration.spec.ts`,
      `${INTEGRATION}/platform/realtime-events/task.integration.spec.ts`,
      `${INTEGRATION}/tracker/tasks/tasks.integration.spec.ts`,
      `${INTEGRATION}/tracker/tasks/time-entries.integration.spec.ts`,
      `${INTEGRATION}/tracker/tasks/timer.integration.spec.ts`,
    ])
  })

  it('ends a stem on a trailing word and turns ies into y', () => {
    expect(select('apps/api/src/modules/tracker/task-timers/a.ts')).toContain(
      `${INTEGRATION}/platform/realtime-events/timer.integration.spec.ts`,
    )
    expect(select('apps/api/src/modules/tracker/time-entries/a.ts')).toContain(
      `${INTEGRATION}/platform/realtime-events/time-entry.integration.spec.ts`,
    )
    expect(select('apps/api/src/modules/tracker/projects/sample/a.ts')).toContain(
      `${INTEGRATION}/platform/realtime-events/project.integration.spec.ts`,
    )
  })

  it('takes every realtime spec when the realtime gateway changes', () => {
    const selected = select(
      'apps/api/src/modules/platform/realtime/realtime.gateway.ts',
    )

    expect(selected).toContain(
      `${INTEGRATION}/platform/realtime.integration.spec.ts`,
    )
    expect(selected).toContain(
      `${INTEGRATION}/platform/realtime-events/presence.integration.spec.ts`,
    )
    expect(selected).toContain(
      `${INTEGRATION}/platform/realtime-events/task.integration.spec.ts`,
    )
  })

  it('takes the file and the folder of an identity feature', () => {
    expect(select('apps/api/src/modules/identity/account/a.ts')).toEqual([
      `${INTEGRATION}/identity/account.integration.spec.ts`,
    ])
    expect(select('apps/api/src/modules/identity/auth/a.ts')).toEqual([
      `${INTEGRATION}/identity/auth/rate-limits.integration.spec.ts`,
      `${INTEGRATION}/identity/auth/register-login.integration.spec.ts`,
    ])
  })

  it('takes the whole group for a feature that has no spec of its own', () => {
    const selected = select('apps/api/src/modules/identity/sessions/a.ts')

    expect(selected).toContain(`${INTEGRATION}/identity/account.integration.spec.ts`)
    expect(selected).toContain(
      `${INTEGRATION}/identity/auth/register-login.integration.spec.ts`,
    )
    expect(selected).toContain(
      `${INTEGRATION}/identity/password-reset.integration.spec.ts`,
    )
    expect(selected).toContain(
      `${INTEGRATION}/platform/realtime-events/session-end.integration.spec.ts`,
    )
    expect(selected).not.toContain(
      `${INTEGRATION}/tracker/labels.integration.spec.ts`,
    )
  })
})

describe('selectSpecs: a file of a group itself', () => {
  it.each([
    'apps/api/src/modules/tracker/tracker.module.ts',
    'apps/api/src/modules/tracker/index.ts',
    'apps/api/src/modules/tracker/tracker.constants.ts',
  ])('%s takes every spec of the group', (file) => {
    const selected = select(file)

    expect(selected).toContain(`${INTEGRATION}/tracker/labels.integration.spec.ts`)
    expect(selected).toContain(
      `${INTEGRATION}/tracker/tasks/timer.integration.spec.ts`,
    )
    expect(selected).not.toContain(
      `${INTEGRATION}/identity/account.integration.spec.ts`,
    )
    expect(selected).not.toContain(
      `${INTEGRATION}/platform/realtime-events/label.integration.spec.ts`,
    )
  })
})

describe('selectSpecs: specs and other files', () => {
  it('takes a changed integration spec itself', () => {
    expect(select(`${INTEGRATION}/tracker/tasks/timer.integration.spec.ts`)).toEqual(
      [`${INTEGRATION}/tracker/tasks/timer.integration.spec.ts`],
    )
    expect(select(`${INTEGRATION}/email-domains.integration.spec.ts`)).toEqual([
      `${INTEGRATION}/email-domains.integration.spec.ts`,
    ])
  })

  it('does not return a spec that no longer exists', () => {
    expect(select(`${INTEGRATION}/tracker/gone.integration.spec.ts`)).toEqual([])
  })

  it('counts both paths of a rename', () => {
    expect(
      select(
        'apps/api/src/modules/tracker/labels/old.service.ts',
        'apps/api/src/modules/workspaces/members/new.service.ts',
      ),
    ).toEqual([
      `${INTEGRATION}/platform/realtime-events/label.integration.spec.ts`,
      `${INTEGRATION}/tracker/labels.integration.spec.ts`,
      `${INTEGRATION}/workspaces/members.integration.spec.ts`,
    ])
  })

  it('takes the console script specs for a change of src/scripts', () => {
    expect(select('apps/api/src/scripts/maintenance-run.ts')).toEqual([
      `${INTEGRATION}/scripts/maintenance-run.integration.spec.ts`,
    ])
  })

  it('takes nothing for web, docs and the other kinds of tests', () => {
    expect(
      select(
        'apps/web/src/main.tsx',
        'ai/workflow.md',
        'README.md',
        'apps/api/tests/unit/tracker/a.spec.ts',
        'apps/api/tests/e2e/tracker/a.e2e.spec.ts',
      ),
    ).toEqual([])
  })

  it('reads Windows separators and lists each spec once', () => {
    expect(
      select(
        'apps\\api\\src\\modules\\tracker\\labels\\labels.service.ts',
        'apps/api/src/modules/tracker/labels/labels.controller.ts',
      ),
    ).toEqual([
      `${INTEGRATION}/platform/realtime-events/label.integration.spec.ts`,
      `${INTEGRATION}/tracker/labels.integration.spec.ts`,
    ])
  })
})
