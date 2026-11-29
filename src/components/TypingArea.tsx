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
  inputRef?: RefObject<HTMLTextAreaElement | null>
  imeLang?: string
  composingText?: string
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

export function TypingArea({
  text,
  caret,
  typed,
  status,
  onFocusRequest,
  onBoxWidth,
  scrollable = false,
  dense = false,
  inputRef,
  imeLang = 'en',
  composingText = '',
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLDivElement>(null)
  const tokens = useMemo(() => tokenize(text), [text])
  const devanagari = hasDevanagari(text)

  useEffect(() => {
    inputRef?.current?.focus()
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
    : 'text-[1.15rem] leading-[2.05] tracking-wide sm:text-[1.35rem] sm:leading-[2.15] md:text-[1.5rem]'

  const heightClass = scrollable
    ? 'max-h-[18rem] overflow-y-auto pr-1 sm:max-h-[22rem] md:max-h-[26rem]'
    : 'min-h-[7.5rem] sm:min-h-[8.5rem] md:min-h-[9.5rem]'

  return (
    <div
      ref={containerRef}
      onClick={() => {
        inputRef?.current?.focus()
        onFocusRequest?.()
      }}
      className="relative w-full min-w-0 outline-none"
    >
      {status === 'idle' && (
        <p className="mb-4 text-center text-sm text-ink-soft/70 rise-in">
          Start typing — no click needed. Tab restarts.
        </p>
      )}
      {status === 'paused' && (
        <p className="mb-4 text-center text-sm font-medium text-teal rise-in">
          Press Enter to continue typing.
        </p>
      )}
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
            devanagari
              ? "font-['Noto_Sans_Devanagari',var(--font-sans),sans-serif]"
              : dense
                ? 'font-sans'
                : 'font-mono'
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
                      data-caret="true"
                      className="caret-blink absolute left-0 top-[0.15em] h-[1.05em] w-[2px] rounded-full bg-amber"
                      aria-hidden
                    />
                  )}{' '}
                </span>
              )
            }

            // Dense book mode: wrap mid-flow like print; practice keeps whole words together.
            const wordClass = dense
              ? 'inline'
              : 'inline-block whitespace-nowrap'

            return (
              <span key={`w-${token.start}-${ti}`} className={wordClass}>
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
          className="pointer-events-none absolute inset-0 z-10 h-full w-full resize-none overflow-hidden bg-transparent text-transparent caret-transparent outline-none"
          onFocus={onFocusRequest}
        />
      </div>
    </div>
  )
}
