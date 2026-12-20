import { describe, expect, test } from 'vitest'
import {
  STATUS_CATEGORY,
  TASK_EVENT_TYPE,
  TASK_FEED_ITEM_KIND,
  TASK_LINK_GROUP,
  TASK_LINK_TYPE,
  type TaskEventChange,
} from '@atrium/shared'
import type {
  CommentFeedEntry,
  EventFeedEntry,
} from '@modules/tracker/tasks/feed/task-feed.types'
import { collectReferences } from '@modules/tracker/tasks/feed/task-feed.utils'

const OWEN = '0195d6c0-0000-7000-8000-0000000000a1'

const ADA = '0195d6c0-0000-7000-8000-0000000000a2'

const TODO = '0195d6c0-0000-7000-8000-0000000000b1'

const DOING = '0195d6c0-0000-7000-8000-0000000000b2'

const LABEL = '0195d6c0-0000-7000-8000-0000000000c1'

const SPRINT = '0195d6c0-0000-7000-8000-0000000000d1'

const LINKED = '0195d6c0-0000-7000-8000-0000000000e1'

const LINK = { linkType: TASK_LINK_TYPE.BLOCKS, group: TASK_LINK_GROUP.BLOCKS }

function event(actorId: string, change: TaskEventChange): EventFeedEntry {
  return {
    kind: TASK_FEED_ITEM_KIND.EVENT,
    id: 'event',
    createdAt: new Date('2026-12-20T10:00:00.000Z'),
    actorId,
    change,
  }
}

function comment(authorId: string): CommentFeedEntry {
  return {
    kind: TASK_FEED_ITEM_KIND.COMMENT,
    id: 'comment',
    createdAt: new Date('2026-12-20T10:00:00.000Z'),
    authorId,
    body: 'Text',
    editedAt: null,
  }
}

describe('collectReferences', () => {
  test('is empty without entries', () => {
    expect(collectReferences([])).toEqual({
      userIds: [],
      statusIds: [],
      labelIds: [],
      sprintIds: [],
      taskIds: [],
    })
  })

  test('takes the author of a comment and the actor of an event as users, once each', () => {
    const references = collectReferences([
      comment(OWEN),
      comment(OWEN),
      event(ADA, {
        type: TASK_EVENT_TYPE.TITLE_CHANGED,
        before: { title: 'a' },
        after: { title: 'b' },
      }),
    ])

    expect(references.userIds).toEqual([OWEN, ADA])
  })

  test('takes the statuses of a status change', () => {
    const references = collectReferences([
      event(OWEN, {
        type: TASK_EVENT_TYPE.STATUS_CHANGED,
        before: { statusId: TODO, category: STATUS_CATEGORY.UNSTARTED },
        after: { statusId: DOING, category: STATUS_CATEGORY.STARTED },
      }),
    ])

    expect(references.statusIds).toEqual([TODO, DOING])
  })

  test('takes the assignees and the sprints of a change but not a missing one', () => {
    const references = collectReferences([
      event(OWEN, {
        type: TASK_EVENT_TYPE.ASSIGNEE_CHANGED,
        before: { assigneeId: null },
        after: { assigneeId: ADA },
      }),
      event(OWEN, {
        type: TASK_EVENT_TYPE.SPRINT_CHANGED,
        before: { sprintId: SPRINT },
        after: { sprintId: null },
      }),
    ])

    expect(references.userIds).toEqual([OWEN, ADA])
    expect(references.sprintIds).toEqual([SPRINT])
  })

  test('takes the labels of both sides once', () => {
    const references = collectReferences([
      event(OWEN, {
        type: TASK_EVENT_TYPE.LABELS_CHANGED,
        before: { labelIds: [LABEL] },
        after: { labelIds: [LABEL] },
      }),
    ])

    expect(references.labelIds).toEqual([LABEL])
  })

  test('takes the task of an added or removed link', () => {
    const references = collectReferences([
      event(OWEN, {
        type: TASK_EVENT_TYPE.LINK_ADDED,
        before: null,
        after: { ...LINK, taskId: LINKED },
      }),
      event(OWEN, {
        type: TASK_EVENT_TYPE.LINK_REMOVED,
        before: { ...LINK, taskId: LINKED },
        after: null,
      }),
    ])

    expect(references.taskIds).toEqual([LINKED])
  })
})
