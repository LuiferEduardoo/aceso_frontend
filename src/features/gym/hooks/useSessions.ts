import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { DateRange } from '@/shared/lib/dates'
import { ApiError } from '@/shared/api/errors'
import { sessionsApi } from '../api/sessionsApi'
import type {
  ExerciseSetInput,
  ExerciseSetUpdate,
  WeekSessionsCreate,
  WeightSuggestion,
  WorkoutSession,
  WorkoutSessionCreate,
  WorkoutSessionUpdate,
} from '../api/types'
import { gymKeys } from './queryKeys'

export function useSessionsInRange(range: DateRange) {
  return useQuery({ queryKey: gymKeys.sessionRange(range), queryFn: () => sessionsApi.list(range) })
}

export function useSession(id: number) {
  return useQuery({ queryKey: gymKeys.session(id), queryFn: () => sessionsApi.get(id) })
}

function useInvalidateSessions() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: gymKeys.sessions() })
}

export function useCreateSession() {
  const invalidate = useInvalidateSessions()
  return useMutation({ mutationFn: (body: WorkoutSessionCreate) => sessionsApi.create(body), onSuccess: invalidate })
}

export function useAddWeekSessions() {
  const invalidate = useInvalidateSessions()
  return useMutation({ mutationFn: (body: WeekSessionsCreate) => sessionsApi.addWeek(body), onSuccess: invalidate })
}

export function useDeleteSession() {
  const invalidate = useInvalidateSessions()
  return useMutation({ mutationFn: (id: number) => sessionsApi.remove(id), onSuccess: invalidate })
}

/** Every mutation that changes a session's content refreshes all session queries. */
export function useSessionMutations(sessionId: number) {
  const invalidate = useInvalidateSessions()
  const opts = { onSuccess: invalidate }
  return {
    update: useMutation({ mutationFn: (body: WorkoutSessionUpdate) => sessionsApi.update(sessionId, body), ...opts }),
    addExercise: useMutation({
      mutationFn: (body: { exercise_id: number; notes?: string | null }) => sessionsApi.addExercise(sessionId, body),
      ...opts,
    }),
    removeExercise: useMutation({ mutationFn: (id: number) => sessionsApi.removeExercise(id), ...opts }),
    addSet: useMutation({
      mutationFn: ({ sessionExerciseId, body }: { sessionExerciseId: number; body: ExerciseSetInput }) =>
        sessionsApi.addSet(sessionExerciseId, body),
      ...opts,
    }),
    updateSet: useMutation({
      mutationFn: ({ setId, body }: { setId: number; body: ExerciseSetUpdate }) => sessionsApi.updateSet(setId, body),
      ...opts,
    }),
    removeSet: useMutation({ mutationFn: (setId: number) => sessionsApi.removeSet(setId), ...opts }),
  }
}

function withSetCompleted(session: WorkoutSession, setId: number, completed: boolean): WorkoutSession {
  return {
    ...session,
    exercises: session.exercises.map((item) => ({
      ...item,
      sets: item.sets.map((set) => (set.id === setId ? { ...set, completed } : set)),
    })),
  }
}

/**
 * Marks sets as done or pending. Updates the cached session right away because sets are ticked
 * mid-workout, often several in a row; requests run one after another so the last tick wins.
 */
export function useToggleSetCompleted(sessionId: number) {
  const queryClient = useQueryClient()
  const sessionKey = gymKeys.session(sessionId)
  const mutationKey = ['toggle-set', sessionId]
  const write = (setId: number, completed: boolean) =>
    queryClient.setQueryData<WorkoutSession>(sessionKey, (session) => session && withSetCompleted(session, setId, completed))

  return useMutation({
    mutationKey,
    scope: { id: mutationKey.join('-') },
    mutationFn: ({ setId, completed }: { setId: number; completed: boolean }) => sessionsApi.updateSet(setId, { completed }),
    onMutate: async ({ setId, completed }) => {
      await queryClient.cancelQueries({ queryKey: sessionKey })
      write(setId, completed)
    },
    onError: (_error, { setId, completed }) => write(setId, !completed),
    // Refetching while another tick is still queued would undo it on screen.
    onSettled: () =>
      queryClient.isMutating({ mutationKey }) === 1
        ? queryClient.invalidateQueries({ queryKey: gymKeys.sessions() })
        : undefined,
  })
}

/** Weights the user outgrew in a session, compared with its routine or with the exercise's working weight. */
export function useWeightSuggestions(sessionId: number) {
  return useQuery({
    queryKey: gymKeys.weightSuggestions(sessionId),
    queryFn: () => sessionsApi.weightSuggestions(sessionId),
    // Editing the routine or the exercise also changes them, so never trust a cached list on mount.
    staleTime: 0,
  })
}

/** Raises the weight in the routine or the exercise; the backend recomputes it from the logged sets. */
export function useAcceptWeightSuggestion(sessionId: number) {
  const queryClient = useQueryClient()
  const key = gymKeys.weightSuggestions(sessionId)
  return useMutation({
    mutationFn: (sessionExerciseId: number) => sessionsApi.acceptWeightSuggestion(sessionExerciseId),
    onSuccess: (_accepted, sessionExerciseId) => {
      queryClient.setQueryData<WeightSuggestion[]>(key, (list) =>
        list?.filter((s) => s.session_exercise_id !== sessionExerciseId),
      )
      // Sessions include the suggestions and the later ones whose planned sets may have been raised.
      for (const queryKey of [gymKeys.sessions(), gymKeys.routines(), gymKeys.exercises()]) {
        void queryClient.invalidateQueries({ queryKey })
      }
    },
    onError: (error) => {
      // 422: the sets or the target changed and the suggestion no longer applies.
      if (error instanceof ApiError && error.status === 422) void queryClient.invalidateQueries({ queryKey: key })
    },
  })
}
