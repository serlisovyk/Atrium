export interface DemoSavedProject {
  person: string
  project: string
}

export interface DemoSavedTask extends DemoSavedProject {
  title: string
}
