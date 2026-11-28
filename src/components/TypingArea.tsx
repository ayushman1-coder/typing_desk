import { useEffect, useRef } from 'react'

type Props = {
  text: string
  caret: number
  typed: string
  status: 'idle' | 'running' | 'finished'
  onFocusRequest?: () => void
}

export function TypingArea({ text, caret, typed, status, onFocusRequest }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    containerRef.current?.focus()
  }, [text])

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="textbox"
      aria-label="Typing test area"
      aria-multiline="true"
      onClick={onFocusRequest}
      className="relative outline-none"
    >
      {status === 'idle' && (
        <p className="mb-4 text-center text-sm text-ink-soft/70 rise-in">
          Start typing — no click needed. Tab restarts.
        </p>
      )}
      <p
        className="font-mono text-[1.15rem] leading-[2.05] tracking-wide sm:text-[1.35rem] sm:leading-[2.15] md:text-[1.5rem]"
        aria-hidden="true"
      >
        {text.split('').map((char, i) => {
          const typedChar = typed[i]
          let className = 'text-pending transition-colors duration-75'
          if (typedChar != null) {
            className =
              typedChar === char
                ? 'text-correct'
                : 'text-wrong bg-coral/15 rounded-sm'
          }
          const isCaret = i === caret && status !== 'finished'
          return (
            <span key={`${i}-${char}`} className={`relative ${className}`}>
              {isCaret && (
                <span
                  className="caret-blink absolute -left-[1px] top-[0.15em] h-[1.15em] w-[2.5px] rounded-full bg-amber"
                  aria-hidden
                />
              )}
              {char === ' ' ? '\u00a0' : char}
            </span>
          )
        })}
        {caret >= text.length && status !== 'finished' && (
          <span
            className="caret-blink inline-block h-[1.15em] w-[2.5px] translate-y-[0.2em] rounded-full bg-amber align-middle"
            aria-hidden
          />
        )}
      </p>
    </div>
  )
}
