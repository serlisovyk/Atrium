import { spawn } from 'node:child_process'
import { Injectable } from '@nestjs/common'
import { STDERR_LIMIT } from './postgres.constants'
import type { PgEnv } from './postgres.types'

@Injectable()
export class CommandService {
  run(
    command: string,
    args: string[],
    env: PgEnv,
    signal?: AbortSignal,
  ): Promise<string> {
    if (signal?.aborted) {
      return Promise.reject(new Error(`${command} was stopped`))
    }

    return new Promise((resolve, reject) => {
      const child = spawn(command, args, {
        env: { ...process.env, ...env },
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      let output = ''
      let errorOutput = ''
      const stop = () => child.kill()

      signal?.addEventListener('abort', stop, { once: true })

      child.stdout.setEncoding('utf8').on('data', (chunk: string) => {
        output += chunk
      })
      child.stderr.setEncoding('utf8').on('data', (chunk: string) => {
        errorOutput = (errorOutput + chunk).slice(-STDERR_LIMIT)
      })
      child.on('error', (error) => {
        reject(new Error(`${command} could not be started: ${error.message}`))
      })
      child.on('close', (code) => {
        signal?.removeEventListener('abort', stop)

        if (signal?.aborted) {
          reject(new Error(`${command} was stopped`))

          return
        }

        if (code === 0) {
          resolve(output)

          return
        }

        reject(
          new Error(`${command} exited with code ${code}: ${errorOutput.trim()}`),
        )
      })
    })
  }
}
