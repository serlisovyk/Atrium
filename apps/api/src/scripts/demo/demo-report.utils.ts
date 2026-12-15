import { DEMO_EXISTS_MESSAGE } from './demo.constants'
import type { DemoSeedResult } from './demo.types'

const COLUMN_GAP = '  '

function toTable(rows: readonly string[][]): string[] {
  const widths = rows.reduce<number[]>((current, row) => {
    return row.map((cell, index) => Math.max(cell.length, current[index] ?? 0))
  }, [])

  return rows.map((row) =>
    row
      .map((cell, index) => cell.padEnd(widths[index] ?? 0))
      .join(COLUMN_GAP)
      .trimEnd(),
  )
}

export function formatDemoReport(result: DemoSeedResult): string {
  if (result.status === 'exists') return DEMO_EXISTS_MESSAGE

  const { registry, password } = result

  const logins = registry
    .listLogins()
    .map(({ email, role, note }) => [email, role, note])

  const projects = registry
    .listProjects()
    .map(({ key, name, workspace, note }) => [`${key} ${name}`, workspace, note])

  const lines = [
    `Demo data created: ${registry.countPeople()} people, ${registry.countWorkspaces()} workspaces.`,
    `The password of every demo person: ${password}`,
    '',
    ...toTable([['Email', 'Role', 'What to look at'], ...logins]),
    '',
    ...toTable([['Project', 'Workspace', 'What to look at'], ...projects]),
  ]

  const links = registry.listLinks().map(({ label, url }) => `${label}: ${url}`)

  if (links.length > 0) lines.push('', ...links)

  const hints = registry.listHints()

  if (hints.length > 0) lines.push('', ...hints)

  return lines.join('\n')
}
