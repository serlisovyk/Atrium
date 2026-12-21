import { Writable } from 'node:stream'
import { z } from 'zod'

const logLineSchema = z.looseObject({
  level: z.number(),
  msg: z.string().optional(),
  requestId: z.string().optional(),
  userId: z.string().optional(),
  workspaceId: z.string().optional(),
  responseTime: z.number().optional(),
  req: z.object({ method: z.string(), path: z.string() }).optional(),
  res: z.object({ statusCode: z.number() }).optional(),
  err: z.object({ message: z.string(), stack: z.string() }).optional(),
})

export type LogLine = z.infer<typeof logLineSchema>

export interface LogCapture {
  stream: Writable
  text: () => string
  lines: () => LogLine[]
  clear: () => void
}

export function createLogCapture(): LogCapture {
  let text = ''

  const stream = new Writable({
    write(chunk: Buffer, _encoding, done) {
      text += chunk.toString()
      done()
    },
  })

  return {
    stream,
    text: () => text,
    lines: () =>
      text
        .split('\n')
        .filter(Boolean)
        .map((line) => logLineSchema.parse(JSON.parse(line))),
    clear: () => {
      text = ''
    },
  }
}

export function createDiscardStream(): Writable {
  return new Writable({
    write(_chunk, _encoding, done) {
      done()
    },
  })
}
