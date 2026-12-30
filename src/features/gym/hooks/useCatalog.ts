import { keepPreviousData, useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query'
import { ApiError } from '@/shared/api/errors'
import { catalogApi } from '../api/catalogApi'
import type { CatalogFilters } from '../api/types'
import { gymKeys } from './queryKeys'
import { useInvalidateExercises } from './useExercises'

export const CATALOG_PAGE_SIZE = 24

/** Catalog entries matching the filters, loaded page by page, with the total of matches. */
export function useCatalogSearch(filters: CatalogFilters, pageSize = CATALOG_PAGE_SIZE) {
  return useInfiniteQuery({
    queryKey: [...gymKeys.catalogSearch(filters), pageSize],
    queryFn: ({ pageParam }) => catalogApi.search({ ...filters, limit: pageSize, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.length * pageSize
      return loaded < lastPage.total ? loaded : undefined
    },
    select: (data) => ({ items: data.pages.flatMap((page) => page.items), total: data.pages[0]?.total ?? 0 }),
    // Keep the grid on screen while the next search loads.
    placeholderData: keepPreviousData,
  })
}

export function useCatalogEntry(id: string) {
  return useQuery({ queryKey: gymKeys.catalogEntry(id), queryFn: () => catalogApi.get(id) })
}

export const isConflict = (error: unknown) => error instanceof ApiError && error.status === 409

export function useAddCatalogExercise() {
  const invalidate = useInvalidateExercises()
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name?: string }) => catalogApi.add(id, name),
    onSuccess: invalidate,
    // The entry may have been added elsewhere: refresh it before showing the conflict.
    onError: (error) => (isConflict(error) ? invalidate() : undefined),
  })
}
