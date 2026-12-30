const STEP = /^\d+\. /

/** Catalog instructions come as numbered lines: show them as a real list. */
export function ExerciseInstructions({ text }: { text: string }) {
  const lines = text.split('\n').filter((line) => line.trim() !== '')
  if (!lines.every((line) => STEP.test(line))) return <p className="text-sm whitespace-pre-line text-ink-soft">{text}</p>
  return (
    <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm text-ink-soft">
      {lines.map((line) => (
        <li key={line}>{line.replace(STEP, '')}</li>
      ))}
    </ol>
  )
}
