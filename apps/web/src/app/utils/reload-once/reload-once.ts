import { RELOAD_GUARD_MS, RELOAD_STAMP_KEY } from '../../constants'

function wasReloadedRecently() {
  const stamp = Number(sessionStorage.getItem(RELOAD_STAMP_KEY))

  const elapsed = Date.now() - stamp
  const isRecent = elapsed < RELOAD_GUARD_MS

  return isRecent
}

export function reloadOnce() {
  try {
    if (wasReloadedRecently()) return false

    sessionStorage.setItem(RELOAD_STAMP_KEY, String(Date.now()))
  } catch {
    return false
  }

  window.location.reload()

  return true
}
