import type {
  DemoLink,
  DemoLogin,
  DemoLoginNote,
  DemoPerson,
  DemoProjectNote,
  DemoWorkspace,
} from './demo.types'

export class DemoRegistry {
  private readonly people = new Map<string, DemoPerson>()

  private readonly workspaces = new Map<string, DemoWorkspace>()

  private readonly projects: DemoProjectNote[] = []

  private readonly logins: DemoLogin[] = []

  private readonly links: DemoLink[] = []

  private readonly hints: string[] = []

  addPerson(person: DemoPerson, login?: DemoLoginNote): void {
    this.people.set(person.key, person)

    if (!login) return

    const { email, name } = person

    this.logins.push({ email, name, ...login })
  }

  hasPerson(key: string): boolean {
    return this.people.has(key)
  }

  person(key: string): DemoPerson {
    const person = this.people.get(key)

    if (!person) throw new Error(`The demo person "${key}" is not created yet`)

    return person
  }

  addWorkspace(workspace: DemoWorkspace): void {
    this.workspaces.set(workspace.key, workspace)
  }

  workspace(key: string): DemoWorkspace {
    const workspace = this.workspaces.get(key)

    if (!workspace) throw new Error(`The demo workspace "${key}" is not created yet`)

    return workspace
  }

  listWorkspaces(): readonly DemoWorkspace[] {
    return [...this.workspaces.values()]
  }

  addProject(project: DemoProjectNote): void {
    this.projects.push(project)
  }

  listProjects(): readonly DemoProjectNote[] {
    return this.projects
  }

  addLink(link: DemoLink): void {
    this.links.push(link)
  }

  addHint(hint: string): void {
    this.hints.push(hint)
  }

  listLogins(): readonly DemoLogin[] {
    return this.logins
  }

  listLinks(): readonly DemoLink[] {
    return this.links
  }

  listHints(): readonly string[] {
    return this.hints
  }

  countPeople(): number {
    return this.people.size
  }

  countWorkspaces(): number {
    return this.workspaces.size
  }
}
