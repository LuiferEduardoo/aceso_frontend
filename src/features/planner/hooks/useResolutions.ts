import { useMutation, useQuery } from '@tanstack/react-query'
import { resolutionsApi } from '../api/resolutionsApi'
import type { ResolutionCreate, ResolutionUpdate } from '../api/types'
import { plannerKeys } from './queryKeys'
import { useInvalidate } from './useInvalidate'

export function useResolutions(year: number) {
  return useQuery({ queryKey: plannerKeys.resolutionList(year), queryFn: () => resolutionsApi.list(year) })
}

/** Runs one request after another, so resolutions written in a row keep their order. */
export function useCreateResolution() {
  const invalidate = useInvalidate(plannerKeys.resolutions())
  return useMutation({
    scope: { id: 'create-resolution' },
    mutationFn: (body: ResolutionCreate) => resolutionsApi.create(body),
    onSuccess: invalidate,
  })
}

export function useUpdateResolution() {
  const invalidate = useInvalidate(plannerKeys.resolutions())
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: ResolutionUpdate }) => resolutionsApi.update(id, body),
    onSuccess: invalidate,
  })
}

export function useDeleteResolution() {
  const invalidate = useInvalidate(plannerKeys.resolutions())
  return useMutation({ mutationFn: (id: number) => resolutionsApi.remove(id), onSuccess: invalidate })
}
