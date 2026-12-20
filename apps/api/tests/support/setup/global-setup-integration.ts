import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { PrismaPg } from '@prisma/adapter-pg'
import type { TestProject } from 'vitest/node'
import { PrismaClient } from '@common/prisma/generated/client'
import { withDatabaseName } from './database-url'
import { TEST_ENV } from './test-env'
import { toWorkerDatabaseName } from './worker-resources'

declare module 'vitest' {
  export interface ProvidedContext {
    databaseTemplateUrl: string
  }
}

const MAINTENANCE_DATABASE = 'postgres'

const PRISMA_CLI = createRequire(import.meta.url).resolve('prisma/build/index.js')

function migrate(databaseUrl: string): void {
  execFileSync(process.execPath, [PRISMA_CLI, 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: 'pipe',
  })
}

async function runOnServer(
  databaseUrl: string,
  statements: string[],
): Promise<void> {
  const maintenanceUrl = withDatabaseName(databaseUrl, MAINTENANCE_DATABASE)
  const client = new PrismaClient({
    adapter: new PrismaPg({ connectionString: maintenanceUrl }),
  })

  try {
    for (const statement of statements) await client.$executeRawUnsafe(statement)
  } finally {
    await client.$disconnect()
  }
}

function toDropStatement(databaseName: string): string {
  return `DROP DATABASE IF EXISTS "${databaseName}" WITH (FORCE)`
}

function toCreateStatement(databaseName: string, template: string): string {
  return `CREATE DATABASE "${databaseName}" TEMPLATE "${template}"`
}

export default async function setup(project: TestProject) {
  const templateUrl = process.env.DATABASE_URL ?? TEST_ENV.DATABASE_URL
  const template = new URL(templateUrl).pathname.slice(1)

  const workerNames = Array.from({ length: project.config.maxWorkers }, (_, index) =>
    toWorkerDatabaseName(templateUrl, index + 1),
  )

  migrate(templateUrl)

  await runOnServer(
    templateUrl,
    workerNames.flatMap((name) => [
      toDropStatement(name),
      toCreateStatement(name, template),
    ]),
  )

  project.provide('databaseTemplateUrl', templateUrl)

  return () => runOnServer(templateUrl, workerNames.map(toDropStatement))
}
