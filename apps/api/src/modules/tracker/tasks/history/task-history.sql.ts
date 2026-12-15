import { STATUS_CATEGORY, TASK_EVENT_TYPE } from '@atrium/shared'
import { Prisma } from '@common/prisma'
import type { CompletionsQuery, CompletionTimelineQuery } from './task-history.types'

export function completionTimelineCte(query: CompletionTimelineQuery): Prisma.Sql {
  const { projectId, doneStatusIds } = query

  const { DONE, STARTED } = STATUS_CATEGORY

  return Prisma.sql`
    done_tasks AS (
      SELECT task.id, task.created_at, task.closed_at
      FROM tasks task
      WHERE task.project_id = ${projectId}::uuid
        AND task.parent_id IS NULL
        AND task.deleted_at IS NULL
        AND task.status_id = ANY(${[...doneStatusIds]}::uuid[])
    ),
    moves AS (
      SELECT
        task_event.task_id,
        task_event.created_at,
        task_event.before ->> 'category' AS from_category,
        task_event.after ->> 'category' AS to_category,
        row_number() OVER (
          PARTITION BY task_event.task_id
          ORDER BY task_event.created_at, task_event.id
        ) AS position
      FROM task_events task_event
      JOIN done_tasks done_task ON done_task.id = task_event.task_id
      WHERE task_event.type = ${TASK_EVENT_TYPE.STATUS_CHANGED}::task_event_type
    ),
    timeline AS (
      SELECT
        done_task.id,
        COALESCE(
          MAX(move.created_at) FILTER (
            WHERE move.to_category = ${DONE} AND move.from_category <> ${DONE}
          ),
          done_task.closed_at,
          done_task.created_at
        ) AS completed_at,
        LEAST(
          MIN(move.created_at) FILTER (
            WHERE move.to_category = ${STARTED} AND move.from_category <> ${STARTED}
          ),
          MIN(done_task.created_at) FILTER (
            WHERE move.position = 1 AND move.from_category = ${STARTED}
          )
        ) AS started_at
      FROM done_tasks done_task
      LEFT JOIN moves move ON move.task_id = done_task.id
      GROUP BY done_task.id, done_task.created_at, done_task.closed_at
    )`
}

export function selectCompletionsByWeek(query: CompletionsQuery): Prisma.Sql {
  const { from, timeZone } = query

  return Prisma.sql`
    WITH ${completionTimelineCte(query)}
    SELECT
      to_char(
        date_trunc('week', completed_at AT TIME ZONE ${timeZone}),
        'YYYY-MM-DD'
      ) AS "weekStart",
      COUNT(*)::int AS "completed"
    FROM timeline
    WHERE completed_at AT TIME ZONE ${timeZone} >= ${from}::date
    GROUP BY 1
    ORDER BY 1`
}

export function selectCycleStats(query: CompletionsQuery): Prisma.Sql {
  const { from, timeZone } = query

  return Prisma.sql`
    WITH ${completionTimelineCte(query)}
    SELECT
      COUNT(*)::int AS "tasks",
      AVG(cycle.seconds)::float8 AS "averageSeconds",
      (percentile_cont(0.5) WITHIN GROUP (ORDER BY cycle.seconds))::float8 AS "medianSeconds"
    FROM (
      SELECT EXTRACT(EPOCH FROM completed_at - started_at) AS seconds
      FROM timeline
      WHERE started_at IS NOT NULL
        AND started_at <= completed_at
        AND completed_at AT TIME ZONE ${timeZone} >= ${from}::date
    ) cycle`
}
