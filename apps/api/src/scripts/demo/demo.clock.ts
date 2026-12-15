import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from '@shared/constants'
import {
  DEMO_CLOCK_DEFAULT_HOUR,
  DEMO_CLOCK_GAP_MS,
  DEMO_FUTURE_MESSAGE,
} from './demo.constants'
import type { DemoWindow } from './demo.types'

function pause(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, DEMO_CLOCK_GAP_MS))
}

function toStartOfDay(moment: Date): Date {
  const start = new Date(moment)

  start.setUTCHours(0, 0, 0, 0)

  return start
}

export class DemoClock {
  private readonly windows: DemoWindow[] = []

  constructor(private readonly today: Date = toStartOfDay(new Date())) {}

  async at(day: number, hour = DEMO_CLOCK_DEFAULT_HOUR, minute = 0): Promise<void> {
    const offset = day * MS_PER_DAY + hour * MS_PER_HOUR + minute * MS_PER_MINUTE

    const virtual = new Date(this.today.getTime() + offset)

    if (virtual.getTime() > Date.now() - MS_PER_MINUTE) {
      throw new Error(`${DEMO_FUTURE_MESSAGE} ${virtual.toISOString()}`)
    }

    await pause()

    this.closeLast()

    await pause()

    const start = new Date()

    this.windows.push({ start, end: start, virtual })
  }

  dateOf(day: number): string {
    const moment = new Date(this.today.getTime() + day * MS_PER_DAY)

    return moment.toISOString().slice(0, 10)
  }

  async finish(): Promise<readonly DemoWindow[]> {
    await pause()

    this.closeLast()

    return this.windows
  }

  private closeLast(): void {
    const last = this.windows.at(-1)

    if (last) last.end = new Date()
  }
}
