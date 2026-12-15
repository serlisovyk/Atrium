export interface SearchTaskKey {
  projectKey: string
  number: number
}

export interface ParsedSearch {
  text: string
  tsQuery: string | null
  taskKey: SearchTaskKey | null
}
