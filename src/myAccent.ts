import { useSyncExternalStore } from 'react'

/**
 * The visitor's own accent. It describes the person rather than the page, so it's kept on their
 * device and never in the URL. If storage is blocked, it lasts until the page is reloaded.
 */
const KEY = 'my-accent'

function load() {
  try { return localStorage.getItem(KEY) ?? undefined } catch { return undefined }
}

let current = load()
const listeners = new Set<() => void>()

function update(id: string | undefined) {
  current = id
  listeners.forEach((cb) => cb())
}

// Another tab changed it. The key is null when everything was cleared.
window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) update(load()) })

export function setMyAccent(id: string | undefined) {
  try {
    if (id) localStorage.setItem(KEY, id)
    else localStorage.removeItem(KEY)
  } catch { /* Storage is blocked or full */ }
  update(id)
}

const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => { listeners.delete(cb) }
}
export const useMyAccent = () => useSyncExternalStore(subscribe, () => current)
