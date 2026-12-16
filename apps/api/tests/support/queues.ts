import { getQueueToken } from '@nestjs/bullmq'
import type { INestApplication } from '@nestjs/common'
import type { TestingModuleBuilder } from '@nestjs/testing'
import { vi } from 'vitest'
import { MAINTENANCE_QUEUE } from '@modules/maintenance/maintenance.constants'
import { MaintenanceProcessor } from '@modules/maintenance/maintenance.processor'

export function createFakeQueue() {
  return {
    name: MAINTENANCE_QUEUE,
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
    upsertJobScheduler: vi.fn(() => Promise.resolve()),
    close: vi.fn(() => Promise.resolve()),
  }
}

export type FakeQueue = ReturnType<typeof createFakeQueue>

export function getFakeQueue(app: INestApplication): FakeQueue {
  return app.get<FakeQueue>(getQueueToken(MAINTENANCE_QUEUE), { strict: false })
}

export function withoutQueues(builder: TestingModuleBuilder): TestingModuleBuilder {
  return builder
    .overrideProvider(getQueueToken(MAINTENANCE_QUEUE))
    .useValue(createFakeQueue())
    .overrideProvider(MaintenanceProcessor)
    .useValue({})
}
