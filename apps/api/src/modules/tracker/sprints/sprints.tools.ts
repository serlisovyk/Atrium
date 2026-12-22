import { Tool } from '@nestjs/mcp'
import { ACCESS_TOKEN_SCOPE } from '@atrium/shared'
import { projectToolSchema } from '@modules/tracker/projects/access'

export function SprintsListTool() {
  return Tool({
    name: 'list-sprints',
    description:
      'List the sprints of a project in the order of their numbers, with their names, states (planned, active for the running one, completed), goals and dates. The sprintId of a task refers to them; create-task and update-task take a planned or an active one by name. A guest reads only the projects they were added to.',
    inputSchema: projectToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.PROJECTS_READ],
    annotations: { readOnlyHint: true },
  })
}
