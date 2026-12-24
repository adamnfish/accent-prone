import { useSyncExternalStore } from 'react'

export interface Route { page: 'home' | 'accent' | 'missing'; id?: string; from?: string; section?: string }

/** Routes live in the hash, so deep links work on static hosting: #/accent/leeds?from=rp */
export function parseRoute(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#/, '').split('?')
  const from = new URLSearchParams(query).get('from') ?? undefined
  if (path === '' || path === '/') return { page: 'home', from }
  const id = path.match(/^\/accent\/([a-z0-9-]+)$/)?.[1]
  return id ? { page: 'accent', id, from } : { page: 'missing', from }
}

const query = (from?: string) => (from ? `?from=${from}` : '')
export const homeLink = (from?: string) => `#/${query(from)}`
export const accentLink = (id: string, from?: string) => `#/accent/${id}${query(from)}`

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}
export function useRoute(): Route {
  return parseRoute(useSyncExternalStore(subscribe, () => window.location.hash))
}
