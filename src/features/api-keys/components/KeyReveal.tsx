import { useEffect, useRef, useState } from 'react'
import { resolveApiBaseUrl } from '@/shared/api/client'
import { Button, Input, Notice } from '@/shared/ui'

type CopyState = 'idle' | 'copied' | 'failed'

const COPIED_FEEDBACK_MS = 2000

interface KeyRevealProps {
  plaintext: string
  onDone: () => void
}

/** One-time view of a new key: it is never shown again once this unmounts. */
export function KeyReveal({ plaintext, onDone }: KeyRevealProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [copy, setCopy] = useState<CopyState>('idle')

  useEffect(() => {
    if (copy !== 'copied') return
    const timer = window.setTimeout(() => setCopy('idle'), COPIED_FEEDBACK_MS)
    return () => window.clearTimeout(timer)
  }, [copy])

  const copyKey = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(plaintext)
      setCopy('copied')
    } catch {
      // No clipboard (insecure context, denied permission): select it for a manual copy.
      inputRef.current?.focus()
      inputRef.current?.select()
      setCopy('failed')
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Notice tone="warning">Guárdala ahora: no podrás verla de nuevo.</Notice>
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Input
            ref={inputRef}
            label="Tu nueva clave"
            value={plaintext}
            readOnly
            spellCheck={false}
            autoComplete="off"
            onFocus={(event) => event.currentTarget.select()}
            className="font-mono text-xs"
          />
        </div>
        <Button variant="secondary" onClick={copyKey} aria-live="polite">
          {copy === 'copied' ? '¡Copiada!' : 'Copiar'}
        </Button>
      </div>
      {copy === 'failed' && (
        <p role="status" className="slide-in text-xs text-ink-muted">
          No se pudo copiar automáticamente. La clave quedó seleccionada: cópiala con Ctrl+C (⌘+C en Mac).
        </p>
      )}
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-ink-soft">Ejemplo de uso</p>
        <pre className="overflow-x-auto rounded-xl bg-surface-muted px-3.5 py-2.5 font-mono text-xs text-ink">
          <code>{`curl -H "X-API-Key: ${plaintext}" ${resolveApiBaseUrl()}/gym/exercises`}</code>
        </pre>
        <p className="text-xs text-ink-muted">Este ejemplo necesita el permiso Gimnasio: Lectura.</p>
      </div>
      <Button onClick={onDone} className="self-end">
        Ya la guardé
      </Button>
    </div>
  )
}
