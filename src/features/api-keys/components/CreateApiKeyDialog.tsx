import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { errorMessage } from '@/shared/api/errors'
import { today } from '@/shared/lib/dates'
import { Button, ErrorMessage, Input, Select } from '@/shared/ui'
import { useCreateApiKey } from '../hooks/useApiKeys'
import { describeApiKeyError } from '../model/errors'
import { customExpiry, EXPIRY_OPTIONS, expiryToIso } from '../model/expiry'
import { nameSchema, scopesSchema } from './apiKeyFields'
import { KeyReveal } from './KeyReveal'
import { ScopeMatrix } from './ScopeMatrix'

const createSchema = z
  .object({
    name: nameSchema,
    scopes: scopesSchema,
    expiry: z.enum(['never', '30', '90', '365', 'custom']),
    customDate: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.expiry !== 'custom') return
    const date = customExpiry(values.customDate)
    if (!date) ctx.addIssue({ code: 'custom', path: ['customDate'], message: 'Elige una fecha' })
    else if (date <= new Date()) ctx.addIssue({ code: 'custom', path: ['customDate'], message: 'Elige una fecha futura' })
  })

type CreateValues = z.infer<typeof createSchema>

interface CreateApiKeyDialogProps {
  /** The key was created and its plaintext is on screen: the dialog must not be dismissed casually. */
  onCreated: () => void
  /** "Ya la guardé" or "Cancelar". */
  onDone: () => void
}

/**
 * Create form, then the one-time reveal. The plaintext only lives in this component's state
 * (the mutation is reset as soon as it lands), so it is gone once the modal unmounts it.
 */
export function CreateApiKeyDialog({ onCreated, onDone }: CreateApiKeyDialogProps) {
  const create = useCreateApiKey()
  const [plaintext, setPlaintext] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { name: '', scopes: [], expiry: 'never', customDate: '' },
  })
  const expiry = useWatch({ control, name: 'expiry' })

  if (plaintext !== null) return <KeyReveal plaintext={plaintext} onDone={onDone} />

  const onSubmit = ({ name, scopes, expiry, customDate }: CreateValues) => {
    if (create.isPending) return
    create.mutate(
      { name, scopes, expires_at: expiryToIso(expiry, customDate) },
      {
        onSuccess: (created) => {
          setPlaintext(created.key)
          // Drop the response (and its plaintext) from the mutation cache right away.
          create.reset()
          onCreated()
        },
        onError: (error) => {
          const { field, error: mapped } = describeApiKeyError(error)
          if (field) setError(field, { message: errorMessage(mapped) })
        },
      },
    )
  }

  const unhandled = create.error && !describeApiKeyError(create.error).field

  return (
    <form onSubmit={handleSubmit(onSubmit)} aria-label="Crear clave de API" className="flex flex-col gap-4" noValidate>
      <Input label="Nombre" placeholder="p. ej. Script de importación" error={errors.name?.message} {...register('name')} />
      <Controller
        control={control}
        name="scopes"
        render={({ field, fieldState }) => (
          <ScopeMatrix value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
        )}
      />
      <Select label="Vencimiento" options={EXPIRY_OPTIONS} {...register('expiry')} />
      {expiry === 'custom' && (
        <Input
          type="date"
          label="Fecha de vencimiento"
          hint="La clave dejará de funcionar al terminar ese día."
          min={today()}
          error={errors.customDate?.message}
          {...register('customDate')}
        />
      )}
      {unhandled && <ErrorMessage error={describeApiKeyError(create.error).error} />}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" loading={create.isPending}>
          Crear clave
        </Button>
      </div>
    </form>
  )
}
