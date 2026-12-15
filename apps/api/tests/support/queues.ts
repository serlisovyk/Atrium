import { getQueueToken } from '@nestjs/bullmq'
import type { TestingModuleBuilder } from '@nestjs/testing'
import { vi } from 'vitest'
import { MAINTENANCE_QUEUE } from '@modules/maintenance/maintenance.constants'
import { MaintenanceProcessor } from '@modules/maintenance/maintenance.processor'

export function createFakeQueue() {
  return {
    on: vi.fn(),
    upsertJobScheduler: vi.fn(() => Promise.resolve()),
    close: vi.fn(() => Promise.resolve()),
  }
}

export function withoutQueues(builder: TestingModuleBuilder): TestingModuleBuilder {
  return builder
    .overrideProvider(getQueueToken(MAINTENANCE_QUEUE))
    .useValue(createFakeQueue())
    .overrideProvider(MaintenanceProcessor)
    .useValue({})
}
