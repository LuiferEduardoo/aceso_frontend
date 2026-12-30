import { useState, type FormEvent } from 'react'
import { Button, Input } from '@/shared/ui'
import { titleSchema } from './resolutionSchema'

interface ResolutionQuickAddProps {
  year: number
  /** Rejects when the resolution could not be saved. */
  onAdd: (title: string) => Promise<unknown>
}

/** One title per Enter: the field empties at once and keeps the focus, so several can be written in a row. */
export function ResolutionQuickAdd({ year, onAdd }: ResolutionQuickAddProps) {
  const [title, setTitle] = useState('')
  const [error, setError] = useState<string>()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const parsed = titleSchema.safeParse(title)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message)
      return
    }
    setTitle('')
    // Give the text back if it was not saved, unless the next one is already being written.
    onAdd(parsed.data).catch(() => setTitle((current) => current || parsed.data))
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-wrap items-start gap-2">
      <div className="min-w-0 flex-1 basis-60">
        <Input
          label={`Nuevo propósito para ${year}`}
          placeholder="Por ejemplo: leer más, correr una media maratón…"
          hint="Pulsa Enter para guardarlo y escribir el siguiente."
          autoComplete="off"
          enterKeyHint="done"
          value={title}
          error={error}
          onChange={(event) => {
            setTitle(event.target.value)
            setError(undefined)
          }}
        />
      </div>
      <Button type="submit" className="sm:mt-6">
        Agregar
      </Button>
    </form>
  )
}
