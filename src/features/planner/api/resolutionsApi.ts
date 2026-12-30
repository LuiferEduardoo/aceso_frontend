import { api, unwrap } from '@/shared/api/client'
import type { Resolution, ResolutionCreate, ResolutionUpdate } from './types'

const byId = (id: number) => ({ params: { path: { resolution_id: id } } })

export const resolutionsApi = {
  list: (year: number): Promise<Resolution[]> => unwrap(api.GET('/planner/resolutions', { params: { query: { year } } })),
  create: (body: ResolutionCreate): Promise<Resolution> => unwrap(api.POST('/planner/resolutions', { body })),
  /** The backend marks it achieved by itself once `current_value` reaches the target. */
  update: (id: number, body: ResolutionUpdate): Promise<Resolution> =>
    unwrap(api.PATCH('/planner/resolutions/{resolution_id}', { ...byId(id), body })),
  remove: async (id: number): Promise<void> => {
    await unwrap(api.DELETE('/planner/resolutions/{resolution_id}', byId(id)))
  },
}
