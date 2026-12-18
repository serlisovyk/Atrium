export interface MentionTreeNode {
  type: string
  value?: string
  children?: MentionTreeNode[]
  position?: {
    start: { offset?: number }
    end: { offset?: number }
  }
  data?: { hProperties?: Record<string, string> }
}

export interface MentionTreeFile {
  value: unknown
}
