'use client'

import { useEffect, useMemo, useRef, type RefObject } from 'react'

type Props = {
  text: string
  caret: number
  typed: string
  status: 'idle' | 'running' | 'paused' | 'finished'
  onFocusRequest?: () => void
  /** Reports the usable text width so word count can fill the box. */
  onBoxWidth?: (width: number) => void
  /** Long exam passages scroll and the caret stays in view. */
  scrollable?: boolean
  /** Book-like dense paragraph (tight leading, little tracking). */
  dense?: boolean
  /** Practice: larger type, dull past words, colored current, highlight upcoming. */
  emphasize?: boolean
  inputRef?: RefObject<HTMLTextAreaElement | null>
  imeLang?: string
  composingText?: string
  /** False after Esc — show re-enter hint. */
  armed?: boolean
  idleHint?: string
  pausedHint?: string
  inactiveHint?: string
  /** Parent already shows the idle banner. */
  hidePausedHint?: boolean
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

function hasDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text)
}

function wordZone(
  start: number,
  length: number,
  caret: number,
): 'past' | 'current' | 'upcoming' {
  const end = start + length
  if (caret >= end) return 'past'
  if (caret >= start && caret < end) return 'current'
  return 'upcoming'
}

export function TypingArea({
  text,
  caret,
  typed,
  status,
  onFocusRequest,
  onBoxWidth,
  scrollable = false,
  dense = false,
  emphasize = false,
  inputRef,
  imeLang = 'en',
  composingText = '',
  armed = true,
  idleHint = 'Start typing — no click needed. Esc leaves this box (stops typing).',
  pausedHint = 'Press Enter to continue typing.',
  inactiveHint = 'Box inactive — click here to type again. Esc leaves the box.',
  hidePausedHint = false,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLDivElement>(null)
  const tokens = useMemo(() => tokenize(text), [text])
  const devanagari = hasDevanagari(text)

  useEffect(() => {
    inputRef?.current?.focus({ preventScroll: true })
  }, [text, inputRef])

  useEffect(() => {
    if (!scrollable) return
    const box = measureRef.current
    const caretEl = box?.querySelector<HTMLElement>('[data-caret="true"]')
    if (!box || !caretEl) return
    const cRect = caretEl.getBoundingClientRect()
    const bRect = box.getBoundingClientRect()
    if (cRect.bottom > bRect.bottom - 8) {
      box.scrollTop += cRect.bottom - bRect.bottom + 24
    } else if (cRect.top < bRect.top + 8) {
      box.scrollTop -= bRect.top + 8 - cRect.top
    }
  }, [caret, scrollable, text])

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

  const typeScale = dense
    ? 'text-[1.05rem] leading-[1.55] tracking-normal sm:text-[1.12rem] sm:leading-[1.58]'
    : emphasize
      ? 'text-[1.35rem] leading-[2.15] tracking-wide sm:text-[1.55rem] sm:leading-[2.25] md:text-[1.75rem]'
      : 'text-[1.15rem] leading-[2.05] tracking-wide sm:text-[1.35rem] sm:leading-[2.15] md:text-[1.5rem]'

  const heightClass = scrollable
    ? 'max-h-[18rem] overflow-y-auto pr-1 sm:max-h-[22rem] md:max-h-[26rem]'
    : emphasize
      ? 'min-h-[8.5rem] sm:min-h-[12rem] md:min-h-[13.5rem]'
      : 'min-h-[7.5rem] sm:min-h-[8.5rem] md:min-h-[9.5rem]'

  return (
    <div
      ref={containerRef}
      onClick={() => {
        inputRef?.current?.focus({ preventScroll: true })
        onFocusRequest?.()
      }}
      className="relative w-full min-w-0 outline-none"
    >
      <p
        className={`mb-2 min-h-5 sm:mb-3 text-center text-sm ${
          !armed
            ? 'font-medium text-amber'
            : status === 'paused'
              ? 'font-medium text-teal'
              : 'text-ink-soft'
        }`}
      >
        {!armed
          ? inactiveHint
          : status === 'paused'
            ? hidePausedHint
              ? '\u00a0'
              : pausedHint
            : status === 'idle'
              ? idleHint
              : '\u00a0'}
      </p>
      {composingText && (
        <p className="mb-2 text-sm text-ink-soft">
          Composing: <span className="font-semibold text-ink">{composingText}</span>
        </p>
      )}
      <div className="relative">
        <div
          ref={measureRef}
          className={`w-full max-w-full break-words ${typeScale} ${heightClass} ${
            dense ? 'text-justify hyphens-none' : ''
          } ${
            emphasize
              ? 'rounded border border-edge bg-panel-muted px-4 py-5 sm:px-6 sm:py-6'
              : ''
          } ${
            devanagari
              ? 'font-typing-hi'
              : dense
                ? 'font-sans'
                : 'font-typing'
          }`}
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
              let className = emphasize ? 'text-ink/35' : 'text-pending'
              if (typedChar != null) {
                className =
                  typedChar === ' ' || typedChar === text[i]
                    ? emphasize
                      ? 'text-correct/45'
                      : 'text-correct'
                    : 'text-wrong bg-coral/15 rounded-sm'
              }
              return (
                <span key={`sp-${i}`} className={`relative inline ${className}`}>
                  {isCaret && (
                    <span
                      data-caret="true"
                      className="caret-blink absolute left-0 top-[0.15em] h-[1.05em] w-[2px] rounded-full bg-amber"
                      aria-hidden
                    />
                  )}{' '}
                </span>
              )
            }

            const zone = emphasize
              ? wordZone(token.start, token.chars.length, caret)
              : null

            const wordClass = dense
              ? 'inline'
              : emphasize
                ? `inline-block whitespace-nowrap rounded-md px-0.5 transition-colors duration-150 ${
                    zone === 'current'
                      ? 'bg-teal/20 ring-1 ring-teal/35'
                      : zone === 'upcoming'
                        ? 'bg-ink/[0.04] dark:bg-mist/[0.06]'
                        : ''
                  }`
                : 'inline-block whitespace-nowrap'

            return (
              <span key={`w-${token.start}-${ti}`} className={wordClass}>
                {token.chars.split('').map((char, offset) => {
                  const i = token.start + offset
                  const typedChar = typed[i]
                  let className = emphasize
                    ? zone === 'upcoming'
                      ? 'text-ink/80'
                      : zone === 'current'
                        ? 'text-teal'
                        : 'text-pending/50'
                    : 'text-pending transition-colors duration-75'
                  if (typedChar != null) {
                    className =
                      typedChar === char
                        ? emphasize
                          ? zone === 'past'
                            ? 'text-correct/40'
                            : 'text-correct font-semibold'
                          : 'text-correct'
                        : 'text-wrong bg-coral/15 rounded-sm'
                  }
                  const isCaret = i === caret && status !== 'finished'
                  return (
                    <span key={i} className={`relative ${className}`}>
                      {isCaret && (
                        <span
                          data-caret="true"
                          className="caret-blink absolute -left-[1px] top-[0.15em] h-[1.05em] w-[2px] rounded-full bg-amber"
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
              data-caret="true"
              className="caret-blink inline-block h-[1.05em] w-[2px] translate-y-[0.2em] rounded-full bg-amber align-middle"
              aria-hidden
            />
          )}
        </div>
        <textarea
          ref={inputRef}
          lang={imeLang}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          aria-label="Typing input. Characters you type are matched against the passage."
          className="absolute inset-0 z-10 h-full w-full resize-none overflow-hidden bg-transparent text-transparent caret-transparent outline-none"
          onFocus={onFocusRequest}
        />
      </div>
    </div>
  )
}
