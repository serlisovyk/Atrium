import { Tool } from '@nestjs/mcp'
import { ACCESS_TOKEN_SCOPE } from '@atrium/shared'
import { projectToolSchema } from '@modules/tracker/projects/access'

export function LabelsListTool() {
  return Tool({
    name: 'list-labels',
    description:
      'List the labels of a project with their names and colors, in the order of names. The labelIds of a task refer to them; create-task and update-task take them by name. A guest reads only the projects they were added to.',
    inputSchema: projectToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.PROJECTS_READ],
    annotations: { readOnlyHint: true },
  })
}
