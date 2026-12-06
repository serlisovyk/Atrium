import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, test } from 'vitest'

const INTEGRATION_DIRECTORY = __dirname

const EMAIL_DOMAIN_PATTERN = /const EMAIL_DOMAIN = '(@[^']+)'/

function findSpecs(directory: string): string[] {
  const entries = readdirSync(directory, { withFileTypes: true })

  return entries.flatMap((entry) => {
    const path = join(directory, entry.name)

    if (entry.isDirectory()) return findSpecs(path)

    if (!entry.name.endsWith('.integration.spec.ts')) return []

    return [path]
  })
}

function readDomain(path: string) {
  const match = EMAIL_DOMAIN_PATTERN.exec(readFileSync(path, 'utf8'))

  return match?.[1]
}

describe('the email domains of the integration specs', () => {
  const domainsBySpec = findSpecs(INTEGRATION_DIRECTORY)
    .map((path) => ({ path, domain: readDomain(path) }))
    .filter(({ domain }) => domain !== undefined)

  test('belong to one spec each, so a cleanup never deletes the accounts of a running file', () => {
    const specsByDomain = Object.groupBy(domainsBySpec, ({ domain }) => domain ?? '')

    const shared = Object.entries(specsByDomain)
      .filter(([, specs]) => (specs?.length ?? 0) > 1)
      .map(([domain, specs]) => ({
        domain,
        specs: specs?.map(({ path }) => relative(INTEGRATION_DIRECTORY, path)),
      }))

    expect(shared).toEqual([])
  })
})
