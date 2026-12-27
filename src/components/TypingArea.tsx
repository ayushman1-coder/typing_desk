'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react'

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
  /** Practice: larger type in a window of a few lines that follows the caret. */
  emphasize?: boolean
  inputRef?: RefObject<HTMLTextAreaElement | null>
  imeLang?: string
  composingText?: string
  /** False after Esc: the cursor waits. */
  armed?: boolean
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

/** The yellow block sits behind the next letter, and long text moves up under it. */
function placeCursor(
  box: HTMLElement | null,
  cursor: HTMLElement | null,
  follow: 'line' | 'edge' | 'none',
) {
  const next = box?.querySelector<HTMLElement>('[data-caret="true"]')
  if (!box || !cursor || !next) return
  const height = next.offsetHeight
  cursor.style.width = `${Math.max(next.offsetWidth, 10)}px`
  cursor.style.height = `${height}px`
  cursor.style.transform = `translate(${next.offsetLeft}px, ${next.offsetTop}px)`
  if (follow === 'line') {
    // Keep one finished line in view above the current one.
    const line = Number.parseFloat(getComputedStyle(next).lineHeight) || height * 1.7
    box.scrollTop = Math.max(0, next.offsetTop - (line - height) / 2 - line)
  } else if (follow === 'edge') {
    const bottom = next.offsetTop + height
    if (bottom > box.scrollTop + box.clientHeight - 8) {
      box.scrollTop = bottom - box.clientHeight + 24
    } else if (next.offsetTop < box.scrollTop + 8) {
      box.scrollTop = next.offsetTop - 8
    }
  }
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
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const cursorRef = useRef<HTMLSpanElement>(null)
  const measureRef = useRef<HTMLDivElement>(null)
  const tokens = useMemo(() => tokenize(text), [text])
  const devanagari = hasDevanagari(text)

  useEffect(() => {
    inputRef?.current?.focus({ preventScroll: true })
  }, [text, inputRef])

  const follow = emphasize ? 'line' : scrollable ? 'edge' : 'none'
  useLayoutEffect(() => {
    placeCursor(scrollRef.current, cursorRef.current, follow)
  }, [caret, text, status, follow])

  // Letters move when the box changes size or the web font arrives.
  useEffect(() => {
    const place = () => placeCursor(scrollRef.current, cursorRef.current, follow)
    const box = scrollRef.current
    if (!box) return
    const ro = new ResizeObserver(place)
    ro.observe(box)
    void document.fonts?.ready.then(place)
    return () => ro.disconnect()
  }, [follow])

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
    ? 'text-[1.15rem] leading-[1.7]'
    : 'type-window text-[1.35rem] font-medium leading-[1.75] sm:text-[1.875rem]'

  return (
    <div
      onClick={() => {
        inputRef?.current?.focus({ preventScroll: true })
        onFocusRequest?.()
      }}
      className="relative w-full min-w-0 outline-none"
    >
      {composingText && (
        <p className="mb-2 text-ink-soft">
          Composing: <span className="font-medium text-ink">{composingText}</span>
        </p>
      )}
      <div className="relative">
        <div
          ref={scrollRef}
          className={`relative isolate w-full max-w-full motion-safe:scroll-smooth ${typeScale} ${
            scrollable
              ? 'max-h-[18rem] overflow-y-auto pr-1 sm:max-h-[22rem] md:max-h-[26rem]'
              : 'overflow-hidden'
          }`}
        >
          {status !== 'finished' && (
            <span
              ref={cursorRef}
              className="type-cursor -z-10"
              data-waiting={status === 'idle' || !armed ? '' : undefined}
              aria-hidden="true"
            />
          )}
          <div
            ref={measureRef}
            className={`w-full max-w-full break-words ${
              devanagari ? 'font-typing-hi' : dense ? 'font-sans' : 'font-typing'
            }`}
            aria-hidden="true"
          >
            {tokens.map((token) => {
              if (token.kind === 'newline') {
                return <br key={`nl-${token.index}`} />
              }
              if (token.kind === 'space') {
                const i = token.index
                const ok = typed[i] == null || typed[i] === ' ' || typed[i] === text[i]
                return (
                  <span
                    key={`sp-${i}`}
                    data-caret={i === caret && status !== 'finished' ? 'true' : undefined}
                    className={ok ? undefined : 'typed-bad'}
                  >
                    {' '}
                  </span>
                )
              }
              return (
                <span
                  key={`w-${token.start}`}
                  className={dense ? 'inline' : 'inline-block whitespace-nowrap'}
                >
                  {token.chars.split('').map((char, offset) => {
                    const i = token.start + offset
                    const typedChar = typed[i]
                    const isCaret = i === caret && status !== 'finished'
                    return (
                      <span
                        key={i}
                        data-caret={isCaret ? 'true' : undefined}
                        className={
                          isCaret
                            ? 'text-[#161616]'
                            : typedChar == null
                              ? 'text-pending'
                              : typedChar === char
                                ? 'typed-ok'
                                : 'typed-bad'
                        }
                      >
                        {char}
                      </span>
                    )
                  })}
                </span>
              )
            })}
            {caret >= text.length && status !== 'finished' && (
              <span data-caret="true" className="inline-block w-3">
                {'\u00a0'}
              </span>
            )}
          </div>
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
