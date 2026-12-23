import { toSavedText } from '@shared/utils/to-saved-text'
import { editTextarea } from '../edit-textarea'

export function dropStalePlaceholders(
  form: HTMLFormElement,
  isRunning: (key: string) => boolean,
) {
  for (const textarea of form.querySelectorAll('textarea')) {
    const text = toSavedText(textarea.value, isRunning)

    if (text === null || text === textarea.value) continue

    editTextarea(textarea, { start: 0, end: textarea.value.length, text })
  }
}
