'use client'

import { useEffect, useMemo, useRef } from 'react'

type Props = {
  text: string
  caret: number
  typed: string
  status: 'idle' | 'running' | 'finished'
  onFocusRequest?: () => void
  /** Reports the usable text width so word count can fill the box. */
  onBoxWidth?: (width: number) => void
}

type Token =
  | { kind: 'word'; start: number; chars: string }
  | { kind: 'space'; index: number }
  | { kind: 'newline'; index: number }

function tokenize(text: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  while (i < text.length) {
    const ch = text[i]
    if (ch === '\n') {
      tokens.push({ kind: 'newline', index: i })
      i += 1
      continue
    }
    if (ch === ' ' || ch === '\t') {
      tokens.push({ kind: 'space', index: i })
      i += 1
      continue
    }
    const start = i
    let chars = ''
    while (i < text.length && text[i] !== ' ' && text[i] !== '\t' && text[i] !== '\n') {
      chars += text[i]
      i += 1
    }
    tokens.push({ kind: 'word', start, chars })
  }
  return tokens
}

export function TypingArea({
  text,
  caret,
  typed,
  status,
  onFocusRequest,
  onBoxWidth,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLDivElement>(null)
  const tokens = useMemo(() => tokenize(text), [text])

  useEffect(() => {
    containerRef.current?.focus()
  }, [text])

  useEffect(() => {
    const el = measureRef.current
    if (!el || !onBoxWidth) return

    const report = () => {
      const width = Math.round(el.getBoundingClientRect().width)
      if (width > 0) onBoxWidth(width)
    }

    report()
    const ro = new ResizeObserver(report)
    ro.observe(el)
    return () => ro.disconnect()
  }, [onBoxWidth])

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="textbox"
      aria-label="Typing test area"
      aria-multiline="true"
      onClick={onFocusRequest}
      className="relative w-full min-w-0 outline-none"
    >
      {status === 'idle' && (
        <p className="mb-4 text-center text-sm text-ink-soft/70 rise-in">
          Start typing — no click needed. Tab restarts.
        </p>
      )}
      <div
        ref={measureRef}
        className="min-h-[7.5rem] w-full max-w-full break-words font-mono text-[1.15rem] leading-[2.05] tracking-wide sm:min-h-[8.5rem] sm:text-[1.35rem] sm:leading-[2.15] md:min-h-[9.5rem] md:text-[1.5rem]"
        aria-hidden="true"
      >
        {tokens.map((token, ti) => {
          if (token.kind === 'newline') {
            return <br key={`nl-${token.index}`} />
          }

          if (token.kind === 'space') {
            const i = token.index
            const typedChar = typed[i]
            const isCaret = i === caret && status !== 'finished'
            let className = 'text-pending'
            if (typedChar != null) {
              className =
                typedChar === ' ' || typedChar === text[i]
                  ? 'text-correct'
                  : 'text-wrong bg-coral/15 rounded-sm'
            }
            return (
              <span key={`sp-${i}`} className={`relative inline ${className}`}>
                {isCaret && (
                  <span
                    className="caret-blink absolute left-0 top-[0.15em] h-[1.15em] w-[2.5px] rounded-full bg-amber"
                    aria-hidden
                  />
                )}{' '}
              </span>
            )
          }

          return (
            <span key={`w-${token.start}-${ti}`} className="inline-block whitespace-nowrap">
              {token.chars.split('').map((char, offset) => {
                const i = token.start + offset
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
                  <span key={i} className={`relative ${className}`}>
                    {isCaret && (
                      <span
                        className="caret-blink absolute -left-[1px] top-[0.15em] h-[1.15em] w-[2.5px] rounded-full bg-amber"
                        aria-hidden
                      />
                    )}
                    {char}
                  </span>
                )
              })}
            </span>
          )
        })}
        {caret >= text.length && status !== 'finished' && (
          <span
            className="caret-blink inline-block h-[1.15em] w-[2.5px] translate-y-[0.2em] rounded-full bg-amber align-middle"
            aria-hidden
          />
        )}
      </div>
    </div>
  )
}
