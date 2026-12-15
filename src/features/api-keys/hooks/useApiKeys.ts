import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiKeysApi, type ApiKey, type ApiKeyUpdate, type CreatedApiKey } from '../api/apiKeysApi'
import { apiKeysKeys } from './queryKeys'

/** Drops the plaintext so it never reaches the list cache. */
function withoutPlaintext({ key: _key, ...read }: CreatedApiKey): ApiKey {
  return read
}

export function useApiKeys() {
  return useQuery({ queryKey: apiKeysKeys.list(), queryFn: apiKeysApi.list })
}

/**
 * The response holds the one-time plaintext. `gcTime: 0` removes the mutation (and its `data`)
 * from the mutation cache as soon as its observer unmounts; the list cache only gets the
 * key's metadata.
 */
export function useCreateApiKey() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: apiKeysApi.create,
    gcTime: 0,
    onSuccess: (created) => {
      queryClient.setQueryData<ApiKey[]>(apiKeysKeys.list(), (keys) =>
        keys ? [withoutPlaintext(created), ...keys] : keys,
      )
      return queryClient.invalidateQueries({ queryKey: apiKeysKeys.all })
    },
  })
}

export function useUpdateApiKey() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: ApiKeyUpdate }) => apiKeysApi.update(id, body),
    onSuccess: (updated) => {
      queryClient.setQueryData<ApiKey[]>(apiKeysKeys.list(), (keys) =>
        keys?.map((key) => (key.id === updated.id ? updated : key)),
      )
      return queryClient.invalidateQueries({ queryKey: apiKeysKeys.all })
    },
  })
}

/** A 404 also refreshes the list: the key is already gone. */
export function useRevokeApiKey() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: apiKeysApi.revoke,
    onSuccess: (_data, id) => {
      queryClient.setQueryData<ApiKey[]>(apiKeysKeys.list(), (keys) => keys?.filter((key) => key.id !== id))
      return queryClient.invalidateQueries({ queryKey: apiKeysKeys.all })
    },
    onError: () => queryClient.invalidateQueries({ queryKey: apiKeysKeys.all }),
  })
}
