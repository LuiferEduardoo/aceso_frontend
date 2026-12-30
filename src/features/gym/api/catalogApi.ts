import { api, resolveApiBaseUrl, unwrap } from '@/shared/api/client'
import type { CatalogEntry, CatalogFilters, CatalogPage, Exercise } from './types'

const byId = (id: string) => ({ params: { path: { catalog_id: id } } })

export const catalogApi = {
  search: (query: CatalogFilters & { limit: number; offset: number }): Promise<CatalogPage> =>
    unwrap(api.GET('/gym/catalog', { params: { query } })),
  get: (id: string): Promise<CatalogEntry> => unwrap(api.GET('/gym/catalog/{catalog_id}', byId(id))),
  /** Without a name, the exercise takes the catalog's. */
  add: (id: string, name?: string): Promise<Exercise> =>
    unwrap(api.POST('/gym/catalog/{catalog_id}/add', { ...byId(id), body: { name } })),
}

/** Catalog images are public, so an <img> can load them straight from the API. */
export function catalogImageSrc(path: string): string {
  return `${resolveApiBaseUrl()}${path}`
}
