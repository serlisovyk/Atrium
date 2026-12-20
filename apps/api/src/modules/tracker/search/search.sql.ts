import { toVisibleProjectsCondition } from '@modules/tracker/projects/access'
import type { TaskKeyParts } from '@modules/tracker/tasks'
import { Prisma } from '@common/prisma'
import { escapeLikeText } from '@shared/utils'
import { SEARCH_HEADLINE_OPTIONS, HEADLINE_MATCH_MARKS } from './search.constants'
import type {
  SearchQueryParams,
  SearchTasksParams,
  SearchWordsParams,
} from './search.types'

function toTsQuery(tsQuery: string): Prisma.Sql {
  return Prisma.sql`to_tsquery('simple', ${tsQuery})`
}

function toExactKey(taskKey: TaskKeyParts | null): Prisma.Sql {
  if (!taskKey) return Prisma.sql`false`

  const { projectKey, number } = taskKey

  return Prisma.sql`(projects.key = ${projectKey} AND tasks.number = ${number}::int)`
}

export function selectSearchTasks(params: SearchTasksParams): Prisma.Sql {
  const { scope, text, tsQuery, taskKey, limit } = params

  const visible = toVisibleProjectsCondition(scope.visibility, scope.userId)

  const query = toTsQuery(tsQuery)

  const exact = toExactKey(taskKey)

  return Prisma.sql`
    WITH ranked AS (
      SELECT
        tasks.id,
        tasks.number,
        tasks.title,
        tasks.description,
        tasks.status_id,
        projects.key AS project_key,
        projects.name AS project_name,
        projects.archived_at IS NOT NULL AS is_archived,
        ${exact} AS is_exact,
        ts_rank(tasks.search, ${query})
          + GREATEST(similarity(tasks.title, ${text}), word_similarity(${text}, tasks.title)) AS score
      FROM tasks
      JOIN projects ON projects.id = tasks.project_id
      WHERE ${visible}
        AND tasks.deleted_at IS NULL
        AND (
          tasks.search @@ ${query}
          OR tasks.title % ${text}
          OR ${text} <% tasks.title
          OR ${exact}
        )
      ORDER BY is_archived, is_exact DESC, score DESC, tasks.id DESC
      LIMIT ${limit}
    )
    SELECT
      ranked.id,
      ranked.number,
      ranked.title,
      ranked.project_key AS "projectKey",
      ranked.project_name AS "projectName",
      ranked.is_archived AS "isArchived",
      statuses.id AS "statusId",
      statuses.name AS "statusName",
      statuses.color AS "statusColor",
      statuses.category AS "statusCategory",
      ts_headline(
        'simple',
        translate(
          CASE
            WHEN to_tsvector('simple', ranked.description) @@ ${query}
              AND NOT to_tsvector('simple', ranked.title) @@ ${query}
            THEN ranked.description
            ELSE ranked.title
          END,
          ${HEADLINE_MATCH_MARKS},
          ''
        ),
        ${query},
        ${SEARCH_HEADLINE_OPTIONS}
      ) AS headline
    FROM ranked
    JOIN statuses ON statuses.id = ranked.status_id
    ORDER BY ranked.is_archived, ranked.is_exact DESC, ranked.score DESC, ranked.id DESC
  `
}

export function selectSearchProjects(params: SearchQueryParams): Prisma.Sql {
  const { scope, text, limit } = params

  const visible = toVisibleProjectsCondition(scope.visibility, scope.userId)

  const contains = `%${escapeLikeText(text)}%`

  return Prisma.sql`
    SELECT
      projects.id,
      projects.key,
      projects.name,
      projects.archived_at IS NOT NULL AS "isArchived"
    FROM projects
    WHERE ${visible}
      AND (
        projects.name ILIKE ${contains}
        OR projects.name % ${text}
        OR projects.key = upper(${text})
      )
    ORDER BY
      projects.archived_at IS NOT NULL,
      projects.key = upper(${text}) DESC,
      similarity(projects.name, ${text}) DESC,
      projects.name,
      projects.id
    LIMIT ${limit}
  `
}

export function selectSearchComments(params: SearchWordsParams): Prisma.Sql {
  const { scope, tsQuery, limit } = params

  const visible = toVisibleProjectsCondition(scope.visibility, scope.userId)

  const query = toTsQuery(tsQuery)

  return Prisma.sql`
    WITH ranked AS (
      SELECT
        task_comments.id,
        task_comments.created_at,
        task_comments.author_id,
        task_comments.body,
        tasks.number AS task_number,
        tasks.title AS task_title,
        projects.key AS project_key,
        projects.name AS project_name,
        projects.archived_at IS NOT NULL AS is_archived,
        ts_rank(task_comments.search, ${query}) AS score
      FROM task_comments
      JOIN tasks ON tasks.id = task_comments.task_id
      JOIN projects ON projects.id = tasks.project_id
      WHERE ${visible}
        AND tasks.deleted_at IS NULL
        AND task_comments.search @@ ${query}
      ORDER BY is_archived, score DESC, task_comments.created_at DESC, task_comments.id DESC
      LIMIT ${limit}
    )
    SELECT
      ranked.id,
      ranked.created_at AS "createdAt",
      users.id AS "authorId",
      users.name AS "authorName",
      ranked.task_number AS "taskNumber",
      ranked.task_title AS "taskTitle",
      ranked.project_key AS "projectKey",
      ranked.project_name AS "projectName",
      ranked.is_archived AS "isArchived",
      ts_headline(
        'simple',
        translate(ranked.body, ${HEADLINE_MATCH_MARKS}, ''),
        ${query},
        ${SEARCH_HEADLINE_OPTIONS}
      ) AS headline
    FROM ranked
    LEFT JOIN users ON users.id = ranked.author_id
    ORDER BY ranked.is_archived, ranked.score DESC, ranked.created_at DESC, ranked.id DESC
  `
}
