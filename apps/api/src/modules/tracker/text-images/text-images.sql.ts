import { FILE_REFERENCE_PATTERN, FILE_REFERENCE_SCHEME } from '@atrium/shared'
import { toVisibleProjectsCondition } from '@modules/tracker/projects/access'
import { Prisma } from '@common/prisma'
import type { VisibleTextsSearch } from './text-images.types'

function selectReferences(texts: Prisma.Sql, ids: string[]): Prisma.Sql {
  return Prisma.sql`
    SELECT DISTINCT (reference.groups[1])::uuid AS "id"
    FROM (${texts}) AS texts
    CROSS JOIN LATERAL regexp_matches(texts.body, ${FILE_REFERENCE_PATTERN.source}, 'g') AS reference(groups)
    WHERE strpos(texts.body, ${FILE_REFERENCE_SCHEME}) > 0
      AND (reference.groups[1])::uuid = ANY(${ids}::uuid[])
  `
}

export function selectAllReferences(ids: string[]): Prisma.Sql {
  const texts = Prisma.sql`
    SELECT description AS body FROM tasks
    UNION ALL
    SELECT body FROM task_comments
    UNION ALL
    SELECT description FROM projects
    UNION ALL
    SELECT description FROM task_templates
  `

  return selectReferences(texts, ids)
}

export function selectVisibleReferences(search: VisibleTextsSearch): Prisma.Sql {
  const { visibility, userId, ids } = search

  const visible = toVisibleProjectsCondition(visibility, userId)

  const texts = Prisma.sql`
    WITH visible AS NOT MATERIALIZED (
      SELECT projects.id, projects.description FROM projects WHERE ${visible}
    ),
    active AS NOT MATERIALIZED (
      SELECT tasks.id, tasks.description
      FROM tasks
      JOIN visible ON visible.id = tasks.project_id
      WHERE tasks.deleted_at IS NULL
    )
    SELECT description AS body FROM visible
    UNION ALL
    SELECT description FROM active
    UNION ALL
    SELECT task_comments.body
    FROM task_comments
    JOIN active ON active.id = task_comments.task_id
    UNION ALL
    SELECT task_templates.description
    FROM task_templates
    JOIN visible ON visible.id = task_templates.project_id
  `

  return selectReferences(texts, ids)
}
