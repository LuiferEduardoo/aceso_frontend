import { useEffect, useState, type Key } from 'react'

export interface ExitingEntry<T> {
  item: T
  /** True while a removed item stays rendered so its exit animation can play. */
  leaving: boolean
}

interface Removed<T> {
  item: T
  index: number
}

/**
 * Keeps items that disappear from `items` rendered for `durationMs` (flagged `leaving`) at their
 * previous position, so a list can animate removals. A duration of 0 (reduced motion) drops
 * them at once. A timer drives it, so it also works where animations never fire (jsdom).
 */
export function useExitingItems<T>(
  items: readonly T[],
  keyOf: (item: T) => Key,
  durationMs: number,
): ExitingEntry<T>[] {
  const [previous, setPrevious] = useState(items)
  const [removed, setRemoved] = useState<Removed<T>[]>([])

  if (previous !== items) {
    setPrevious(items)
    const present = new Set(items.map(keyOf))
    const gone = previous.flatMap((item, index) => (present.has(keyOf(item)) ? [] : [{ item, index }]))
    const revived = removed.some((entry) => present.has(keyOf(entry.item)))
    if ((gone.length > 0 && durationMs > 0) || revived) {
      setRemoved((current) => [
        ...current.filter((entry) => !present.has(keyOf(entry.item))),
        ...(durationMs > 0 ? gone : []),
      ])
    }
  }

  useEffect(() => {
    if (removed.length === 0) return
    const timer = window.setTimeout(() => setRemoved([]), durationMs)
    return () => window.clearTimeout(timer)
  }, [removed, durationMs])

  const entries: ExitingEntry<T>[] = items.map((item) => ({ item, leaving: false }))
  for (const { item, index } of [...removed].sort((a, b) => a.index - b.index)) {
    entries.splice(Math.min(index, entries.length), 0, { item, leaving: true })
  }
  return entries
}
