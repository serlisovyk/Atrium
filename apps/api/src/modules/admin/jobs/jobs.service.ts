import { randomUUID } from 'node:crypto'
import {
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleInit,
} from '@nestjs/common'
import type { Queue } from 'bullmq'
import {
  AUDIT_EVENT_TYPE,
  type AdminJob,
  type AdminJobRunResponse,
  type AdminJobsResponse,
} from '@atrium/shared'
import { AuditService } from '@modules/platform/audit'
import {
  KEPT_COMPLETED_JOBS,
  KEPT_FAILED_JOBS,
  warnOnQueueError,
} from '@common/queue'
import { toAdminJob } from './jobs.utils'
import {
  EMPTY_JOB_DATA,
  JOB_ALREADY_RUNNING_MESSAGE,
  JOB_NOT_FOUND_MESSAGE,
  JOB_QUEUES_TOKEN,
} from './jobs.constants'

@Injectable()
export class JobsService implements OnModuleInit {
  private readonly logger = new Logger(JobsService.name)

  constructor(
    @Inject(JOB_QUEUES_TOKEN) private readonly queues: Queue[],
    private readonly auditService: AuditService,
  ) {}

  onModuleInit(): void {
    for (const queue of this.queues) warnOnQueueError(queue, this.logger)
  }

  async list(): Promise<AdminJobsResponse> {
    const perQueue = await Promise.all(
      this.queues.map((queue) => this.listQueue(queue)),
    )

    return { jobs: perQueue.flat() }
  }

  async run(adminId: string, name: string): Promise<AdminJobRunResponse> {
    const queue = await this.findQueueOf(name)

    const jobId = randomUUID()

    const job = await queue.add(name, EMPTY_JOB_DATA, {
      jobId,
      deduplication: { id: name },
    })

    if (job.id !== jobId) {
      throw new ConflictException(JOB_ALREADY_RUNNING_MESSAGE)
    }

    const details = { queue: queue.name, name }

    await this.auditService.record({
      type: AUDIT_EVENT_TYPE.JOB_RUN_REQUESTED,
      actorId: adminId,
      details,
    })

    return details
  }

  private async listQueue(queue: Queue): Promise<AdminJob[]> {
    const [schedulers, completed, failed] = await Promise.all([
      queue.getJobSchedulers(),
      queue.getCompleted(0, KEPT_COMPLETED_JOBS - 1),
      queue.getFailed(0, KEPT_FAILED_JOBS - 1),
    ])

    return schedulers
      .toSorted((a, b) => a.name.localeCompare(b.name))
      .map((scheduler) => toAdminJob(queue.name, scheduler, completed, failed))
  }

  private async findQueueOf(name: string): Promise<Queue> {
    const schedulers = await Promise.all(
      this.queues.map((queue) => queue.getJobScheduler(name)),
    )

    const queue =
      this.queues[schedulers.findIndex((scheduler) => scheduler !== undefined)]

    if (!queue) throw new NotFoundException(JOB_NOT_FOUND_MESSAGE)

    return queue
  }
}
