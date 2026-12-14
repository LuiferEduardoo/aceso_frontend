import { errorMessage } from '@/shared/api/errors'

interface ErrorMessageProps {
  error: unknown
  title?: string
}

export function ErrorMessage({ error, title }: ErrorMessageProps) {
  if (!error) return null
  return (
    <div role="alert" className="rounded-xl border border-danger-line bg-danger-soft px-3.5 py-2.5 text-sm text-danger-ink">
      {title && <p className="font-semibold">{title}</p>}
      <p>{errorMessage(error)}</p>
    </div>
  )
}
