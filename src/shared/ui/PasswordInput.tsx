import { useCallback, useId, useLayoutEffect, useRef, useState, type Ref } from 'react'
import { cn } from '@/shared/lib/cn'
import { controlClass, Field } from './Field'
import type { InputProps } from './Input'

export type PasswordInputProps = Omit<InputProps, 'type'>

function assignRef<T>(ref: Ref<T> | undefined, node: T | null) {
  if (typeof ref === 'function') ref(node)
  else if (ref) ref.current = node
}

/**
 * Labelled password field with a show/hide toggle. Same label/error/hint wiring as `Input`.
 * The toggle keeps focus (and the caret) in the field when clicked with a pointer.
 */
export function PasswordInput({ label, error, hint, id, className, ref, ...props }: PasswordInputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const [visible, setVisible] = useState(false)
  const [toggled, setToggled] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const pendingSelection = useRef<[number | null, number | null] | null>(null)

  const setRefs = useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node
      assignRef(ref, node)
    },
    [ref],
  )

  // Some browsers reset the selection when `type` changes; put the caret back where it was.
  useLayoutEffect(() => {
    const selection = pendingSelection.current
    const input = inputRef.current
    pendingSelection.current = null
    if (selection && input && document.activeElement === input) input.setSelectionRange(selection[0], selection[1])
  }, [visible])

  const toggle = () => {
    const input = inputRef.current
    if (input && document.activeElement === input) pendingSelection.current = [input.selectionStart, input.selectionEnd]
    setVisible((current) => !current)
    setToggled(true)
  }

  return (
    <Field id={inputId} label={label} error={error} hint={hint}>
      <div className="relative">
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={cn(controlClass, 'pr-11!', className)}
          {...props}
          ref={setRefs}
          type={visible ? 'text' : 'password'}
        />
        <button
          type="button"
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={visible}
          aria-controls={inputId}
          // Keep focus in the input on pointer clicks so the caret does not jump.
          onMouseDown={(event) => event.preventDefault()}
          onClick={toggle}
          disabled={props.disabled}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-ink-muted transition-colors hover:text-ink disabled:text-ink-faint motion-reduce:transition-none"
        >
          <EyeIcon slashed={visible} pop={toggled ? (visible ? 'a' : 'b') : undefined} />
        </button>
      </div>
    </Field>
  )
}

/** Eye that gets a slash drawn across it (stroke-dashoffset) while the password is visible. */
function EyeIcon({ slashed, pop }: { slashed: boolean; pop?: 'a' | 'b' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="eye-icon size-5"
      data-pop={pop}
    >
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
      <path
        className="eye-slash"
        d="M4 4l16 16"
        pathLength={1}
        strokeDasharray="1"
        style={{ strokeDashoffset: slashed ? 0 : 1 }}
      />
    </svg>
  )
}
