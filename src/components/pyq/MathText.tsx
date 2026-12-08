'use client'

import katex from 'katex'
import { useMemo } from 'react'
import 'katex/dist/katex.min.css'

type Props = {
  latex: string
  display?: boolean
  className?: string
}

export function MathText({ latex, display = false, className }: Props) {
  const html = useMemo(() => renderMixed(latex || '', display), [latex, display])
  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

function renderMixed(input: string, forceDisplay: boolean): string {
  const text = input.trim()
  if (!text) return ''

  // Already wrapped in $...$ or $$...$$
  if (/\$\$[\s\S]+\$\$/.test(text) || /\$[^$]+\$/.test(text)) {
    return text.replace(/\$\$([\s\S]+?)\$\$/g, (_m, body: string) =>
      safeKatex(body, true),
    ).replace(/\$([^$]+?)\$/g, (_m, body: string) => safeKatex(body, false))
  }

  // Raw latex — try katex; on failure escape as text
  if (/\\[a-zA-Z]+|[_^{}]/.test(text)) {
    return safeKatex(text, forceDisplay)
  }

  return escapeHtml(text)
}

function safeKatex(body: string, displayMode: boolean): string {
  try {
    return katex.renderToString(body, {
      throwOnError: false,
      displayMode,
      strict: 'ignore',
    })
  } catch {
    return escapeHtml(body)
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
