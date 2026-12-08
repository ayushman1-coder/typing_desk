'use client'

import katex from 'katex'
import { useMemo } from 'react'
import { softenPlainSpacing } from '@/lib/pyq/format'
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
    let out = ''
    let last = 0
    const pattern = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g
    let match: RegExpExecArray | null
    while ((match = pattern.exec(text)) !== null) {
      const before = text.slice(last, match.index)
      out += escapeHtml(softenPlainSpacing(before))
      const body = match[1] != null ? match[1] : match[2]
      const displayMode = match[1] != null
      const rendered = safeKatex(body, displayMode || forceDisplay)
      const prevChar = match.index > 0 ? text[match.index - 1] : ' '
      const nextIndex = match.index + match[0].length
      const nextChar = nextIndex < text.length ? text[nextIndex] : ' '
      const padLeft = /[A-Za-z0-9]/.test(prevChar) ? ' ' : ''
      const padRight = /[A-Za-z0-9]/.test(nextChar) ? ' ' : ''
      out += padLeft + rendered + padRight
      last = nextIndex
    }
    out += escapeHtml(softenPlainSpacing(text.slice(last)))
    return out
  }

  // Raw latex — try katex; on failure escape as text
  if (/\\[a-zA-Z]+|[_^{}]/.test(text)) {
    return safeKatex(text, forceDisplay)
  }

  return escapeHtml(softenPlainSpacing(text))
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
