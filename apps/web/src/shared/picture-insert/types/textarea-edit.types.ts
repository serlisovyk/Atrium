export interface TextareaEdit {
  start: number
  end: number
  text: string
}

export interface EditingDocument {
  execCommand: (command: string, showUI?: boolean, value?: string) => boolean
}
