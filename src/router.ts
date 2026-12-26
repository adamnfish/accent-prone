import { useSyncExternalStore } from 'react'

export interface Route { page: 'home' | 'accent' | 'missing'; id?: string; section?: string }

/** Routes live in the hash, so deep links work on static hosting: #/accent/leeds */
export function parseRoute(hash: string): Route {
  // Older links end in "?from=rp", which is ignored
  const [path = ''] = hash.replace(/^#/, '').split('?')
  if (path === '' || path === '/') return { page: 'home' }
  const id = path.match(/^\/accent\/([a-z0-9-]+)$/)?.[1]
  return id ? { page: 'accent', id } : { page: 'missing' }
}

export const HOME_LINK = '#/'
export const accentLink = (id: string) => `#/accent/${id}`

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}
export function useRoute(): Route {
  return parseRoute(useSyncExternalStore(subscribe, () => window.location.hash))
}
