export function removeLocalStorage(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    return
  }
}
