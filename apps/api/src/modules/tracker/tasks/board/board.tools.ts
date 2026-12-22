import { Tool } from '@nestjs/mcp'
import { ACCESS_TOKEN_SCOPE } from '@atrium/shared'
import { getBoardToolSchema } from './board.schema'

export function BoardGetTool() {
  return Tool({
    name: 'get-board',
    description:
      'Read the board of a project: its statuses, the columns, in order, and the cards without descriptions. A card is in the column of its statusId; list-members names its assigneeId, list-labels its labelIds, list-sprints its sprintId. A column shows its first 30 cards; hiddenTaskCounts counts the rest by status id. Finished tasks stay for 14 days. A guest reads only the projects they were added to.',
    inputSchema: getBoardToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.TASKS_READ],
    annotations: { readOnlyHint: true },
  })
}
