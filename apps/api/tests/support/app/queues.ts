import { getQueueToken } from '@nestjs/bullmq'
import type { INestApplication } from '@nestjs/common'
import type { TestingModuleBuilder } from '@nestjs/testing'
import { vi } from 'vitest'
import { BACKUP_QUEUE } from '@atrium/shared'
import { NOTIFY_QUEUE } from '@modules/activity/notifications/notifications.constants'
import { NotificationsProcessor } from '@modules/activity/notifications/queue'
import { FILE_REMOVAL_QUEUE } from '@modules/platform/files/removal/file-removal.constants'
import { FileRemovalProcessor } from '@modules/platform/files/removal/file-removal.processor'
import { MAINTENANCE_QUEUE } from '@modules/platform/maintenance/maintenance.constants'
import { MaintenanceProcessor } from '@modules/platform/maintenance/maintenance.processor'

export function createFakeQueue(name = MAINTENANCE_QUEUE) {
  return {
    name,
    on: vi.fn(),
    add: vi.fn((_name: string, _data: object, options: { jobId: string }) =>
      Promise.resolve({ id: options.jobId }),
    ),
    getJobScheduler: vi.fn((_name: string): Promise<unknown> =>
      Promise.resolve(undefined),
    ),
    getJobSchedulers: vi.fn((): Promise<unknown[]> => Promise.resolve([])),
    getCompleted: vi.fn((): Promise<unknown[]> => Promise.resolve([])),
    getFailed: vi.fn((): Promise<unknown[]> => Promise.resolve([])),
    getJobCounts: vi.fn((): Promise<Record<string, number>> => Promise.resolve({})),
    upsertJobScheduler: vi.fn(() => Promise.resolve()),
    close: vi.fn(() => Promise.resolve()),
  }
}

export type FakeQueue = ReturnType<typeof createFakeQueue>

export function getFakeQueue(
  app: INestApplication,
  name = MAINTENANCE_QUEUE,
): FakeQueue {
  return app.get<FakeQueue>(getQueueToken(name), { strict: false })
}

export function withoutQueues(builder: TestingModuleBuilder): TestingModuleBuilder {
  return builder
    .overrideProvider(getQueueToken(MAINTENANCE_QUEUE))
    .useValue(createFakeQueue())
    .overrideProvider(MaintenanceProcessor)
    .useValue({})
    .overrideProvider(getQueueToken(FILE_REMOVAL_QUEUE))
    .useValue(createFakeQueue(FILE_REMOVAL_QUEUE))
    .overrideProvider(FileRemovalProcessor)
    .useValue({})
    .overrideProvider(getQueueToken(NOTIFY_QUEUE))
    .useValue(createFakeQueue(NOTIFY_QUEUE))
    .overrideProvider(NotificationsProcessor)
    .useValue({})
    .overrideProvider(getQueueToken(BACKUP_QUEUE))
    .useValue(createFakeQueue(BACKUP_QUEUE))
}
