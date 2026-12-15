import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { errorMessage } from '@/shared/api/errors'
import { Button, ErrorMessage, Input } from '@/shared/ui'
import type { ApiKey } from '../api/apiKeysApi'
import { useUpdateApiKey } from '../hooks/useApiKeys'
import { describeApiKeyError } from '../model/errors'
import { sortScopes } from '../model/scopes'
import { nameSchema, scopesSchema } from './apiKeyFields'
import { ScopeMatrix } from './ScopeMatrix'

const editSchema = z.object({ name: nameSchema, scopes: scopesSchema })

type EditValues = z.infer<typeof editSchema>

interface EditApiKeyDialogProps {
  apiKey: ApiKey
  onDone: () => void
}

/** Rename a key or replace its scopes (PATCH). The secret and expiry cannot change. */
export function EditApiKeyDialog({ apiKey, onDone }: EditApiKeyDialogProps) {
  const update = useUpdateApiKey()
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: { name: apiKey.name, scopes: sortScopes(apiKey.scopes) },
  })

  const onSubmit = ({ name, scopes }: EditValues) => {
    if (update.isPending) return
    update.mutate(
      { id: apiKey.id, body: { name, scopes } },
      {
        onSuccess: onDone,
        onError: (error) => {
          const { field, error: mapped } = describeApiKeyError(error)
          if (field === 'name' || field === 'scopes') setError(field, { message: errorMessage(mapped) })
        },
      },
    )
  }

  const field = describeApiKeyError(update.error).field
  const unhandled = update.error && field !== 'name' && field !== 'scopes'

  return (
    <form onSubmit={handleSubmit(onSubmit)} aria-label="Editar clave de API" className="flex flex-col gap-4" noValidate>
      <Input label="Nombre" error={errors.name?.message} {...register('name')} />
      <Controller
        control={control}
        name="scopes"
        render={({ field: scopes, fieldState }) => (
          <ScopeMatrix value={scopes.value} onChange={scopes.onChange} error={fieldState.error?.message} />
        )}
      />
      {unhandled && <ErrorMessage error={describeApiKeyError(update.error).error} />}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" loading={update.isPending}>
          Guardar cambios
        </Button>
      </div>
    </form>
  )
}
