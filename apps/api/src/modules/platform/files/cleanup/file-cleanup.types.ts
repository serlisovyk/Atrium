export interface AbandonedFiles {
  createdBefore: Date
  staleBefore: Date
  take: number
}
