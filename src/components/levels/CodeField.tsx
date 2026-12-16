import { motion } from 'motion/react'
import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react'
import { cn } from '@/lib/utils'

/**
 * The brand's answer field: a few underlined cells in poster type.
 * Typing moves to the next cell, Backspace goes back, paste fills every cell, Enter checks.
 * After a wrong try the field shudders twice and the lines turn red (300 ms).
 */
export function CodeField({
  id,
  label,
  length = 3,
  kind,
  value,
  onChange,
  onSubmit,
  wrongKey,
  disabled,
}: {
  id: string
  label: string
  length?: number
  kind: 'digit' | 'letter'
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  /** Changes on every wrong try: replays the shudder and keeps the lines red until the next edit. */
  wrongKey?: number | null
  disabled?: boolean
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const pattern = kind === 'digit' ? /\d/ : /[a-z]/i
  const clean = (raw: string) =>
    [...raw]
      .filter((ch) => pattern.test(ch))
      .join('')
      .toUpperCase()
      .slice(0, length)

  const setAt = (i: number, ch: string) => {
    const cells = Array.from({ length }, (_, k) => value[k] ?? '')
    cells[i] = ch
    // Keep the value packed from the left so "4_3" never happens.
    onChange(cells.join('').slice(0, length))
  }

  const focus = (i: number) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus()

  const onKey = (i: number) => (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      onSubmit()
    } else if (e.key === 'Backspace') {
      e.preventDefault()
      if (value[i]) setAt(i, '')
      else if (i > 0) {
        setAt(i - 1, '')
        focus(i - 1)
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      focus(i - 1)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      focus(i + 1)
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault()
      if (!pattern.test(e.key)) return
      // Typing into a later cell while earlier ones are empty fills the first empty one.
      const at = Math.min(i, value.length)
      setAt(at, e.key.toUpperCase())
      focus(at + 1)
    }
  }

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const next = clean(e.clipboardData.getData('text'))
    onChange(next)
    focus(next.length)
  }

  const wrong = wrongKey != null

  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend id={`${id}-label`} className="label mb-1 text-[10px] font-normal text-ash">
        {label}
      </legend>
      <motion.div
        key={wrongKey ?? 'ok'}
        animate={wrong ? { x: [0, -6, 6, -6, 6, 0] } : undefined}
        transition={{ duration: 0.3 }}
        className="flex gap-3"
      >
        {Array.from({ length }, (_, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el
            }}
            value={value[i] ?? ''}
            onChange={(e) => {
              // Phones without key events (autocomplete, voice) land here.
              const next = clean(e.target.value)
              if (next) {
                setAt(Math.min(i, value.length), next.slice(-1))
                focus(Math.min(i, value.length) + 1)
              }
            }}
            onKeyDown={onKey(i)}
            onPaste={onPaste}
            onFocus={(e) => e.currentTarget.select()}
            inputMode={kind === 'digit' ? 'numeric' : 'text'}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            maxLength={1}
            aria-label={`${label}, ${kind} ${i + 1} of ${length}`}
            className={cn(
              'display h-[76px] w-[62px] min-w-0 border-b-2 bg-transparent p-0 text-center text-[46px] text-paper caret-signal outline-none transition-colors',
              'focus:border-signal focus:bg-paper/[0.04] focus-visible:outline-none',
              wrong ? 'border-alarm' : 'border-paper/50',
              'disabled:border-line disabled:text-faint',
            )}
          />
        ))}
      </motion.div>
    </fieldset>
  )
}
