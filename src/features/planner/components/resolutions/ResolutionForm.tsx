import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { numberToInput, orNull } from '@/shared/lib/forms'
import { Button, ErrorMessage, Input, Textarea } from '@/shared/ui'
import type { Resolution, ResolutionCreate } from '../../api/types'
import { resolutionSchema } from './resolutionSchema'

interface ResolutionFormProps {
  initial?: Resolution
  pending: boolean
  error: unknown
  onSubmit: (body: Omit<ResolutionCreate, 'year'>) => void
  onCancel: () => void
}

/** Presentational editor; the target is optional and makes the resolution measurable. */
export function ResolutionForm({ initial, pending, error, onSubmit, onCancel }: ResolutionFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(resolutionSchema),
    defaultValues: {
      title: initial?.title ?? '',
      notes: initial?.notes ?? '',
      target_value: numberToInput(initial?.target_value),
      unit: initial?.unit ?? '',
    },
  })

  return (
    <form
      noValidate
      className="flex flex-col gap-3"
      onSubmit={handleSubmit((v) =>
        onSubmit({ title: v.title, notes: orNull(v.notes), target_value: orNull(v.target_value), unit: orNull(v.unit) }),
      )}
    >
      <Input label="Propósito" error={errors.title?.message} {...register('title')} />
      <Textarea label="Notas" placeholder="Por qué te importa, cómo vas a lograrlo…" {...register('notes')} />
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="col-span-2 mb-1 text-sm font-medium text-ink-soft">Meta medible (opcional)</legend>
        <Input label="Meta" inputMode="decimal" placeholder="12" error={errors.target_value?.message} {...register('target_value')} />
        <Input label="Unidad" placeholder="libros, km, kg…" error={errors.unit?.message} {...register('unit')} />
      </fieldset>
      <ErrorMessage error={error} />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" loading={pending}>
          {initial ? 'Guardar cambios' : 'Crear propósito'}
        </Button>
      </div>
    </form>
  )
}
