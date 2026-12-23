import type { UploadQueue } from '../../types'

type Job = (signal: AbortSignal) => Promise<void>

export function createUploadQueue(limit: number): UploadQueue {
  const waiting = new Map<string, Job>()
  const running = new Map<string, AbortController>()

  const run = async (id: string, job: Job, controller: AbortController) => {
    try {
      await job(controller.signal)
    } finally {
      running.delete(id)
      startWaiting()
    }
  }

  const startWaiting = () => {
    for (const [id, job] of waiting) {
      if (running.size >= limit) return

      const controller = new AbortController()

      waiting.delete(id)
      running.set(id, controller)
      void run(id, job, controller)
    }
  }

  const add = (id: string, job: Job) => {
    waiting.set(id, job)
    startWaiting()
  }

  const cancel = (id: string) => {
    waiting.delete(id)
    running.get(id)?.abort()
  }

  const cancelAll = () => {
    waiting.clear()
    running.forEach((controller) => controller.abort())
  }

  return { add, cancel, cancelAll }
}
