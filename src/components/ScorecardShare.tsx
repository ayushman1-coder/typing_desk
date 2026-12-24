'use client'

import { useState } from 'react'
import { getPreset } from '../data/examPresets'
import { formatDayMonthYear } from '../lib/dates'
import type { ExamMock } from '../lib/examStorage'
import { t, type UiLang } from '../lib/i18n'
import { Icon } from './Icons'

type Props = {
  mock: ExamMock
  lang: UiLang
}

const TEXT = {
  en: {
    speed: 'words a minute',
    errors: 'errors',
    opened: 'Ready to send.',
    saved: 'Picture saved. You can now send it on WhatsApp or Telegram.',
    failed: 'The picture could not be made in this browser.',
  },
  hi: {
    speed: 'शब्द प्रति मिनट',
    errors: 'त्रुटि',
    opened: 'भेजने के लिए तैयार।',
    saved: 'चित्र सहेज लिया। अब इसे WhatsApp या Telegram पर भेज सकते हैं।',
    failed: 'इस ब्राउज़र में चित्र नहीं बन सका।',
  },
} satisfies Record<UiLang, unknown>

const W = 1080
const H = 1350

/** A tall picture, sized for a chat or a status. */
async function drawCard(mock: ExamMock, lang: UiLang): Promise<Blob | null> {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const copy = t(lang)
  const text = TEXT[lang]
  const family = getComputedStyle(document.body).fontFamily
  const say = (words: string, x: number, y: number, size: number, colour: string, max?: number) => {
    ctx.font = `400 ${size}px ${family}`
    ctx.fillStyle = colour
    // A long exam name shrinks to fit.
    const width = ctx.measureText(words).width
    if (max && width > max) ctx.font = `400 ${Math.floor((size * max) / width)}px ${family}`
    ctx.fillText(words, x, y)
  }
  const ink = '#ededed'
  const soft = '#a0a0a0'
  const green = '#4cc38a'
  const left = 84

  ctx.fillStyle = '#131313'
  ctx.fillRect(0, 0, W, H)

  // The mark: a keycap with the typing cursor.
  ctx.fillStyle = ink
  ctx.beginPath()
  ctx.roundRect(left, 84, 64, 64, 16)
  ctx.fill()
  ctx.fillStyle = '#131313'
  ctx.fillRect(left + 17, 127, 30, 5)
  ctx.fillStyle = '#d99a0b'
  ctx.fillRect(left + 29, 98, 6, 22)
  say(copy.brand, left + 86, 130, 40, ink)

  const preset = getPreset(mock.presetId)
  say(lang === 'hi' ? preset.nameHi : mock.presetName, left, 300, 60, ink, W - left * 2)
  say(copy.qualified, left, 372, 44, green)
  if ('letterSpacing' in ctx) ctx.letterSpacing = '-14px'
  say(String(mock.score.netWpm), left - 14, 720, 340, ink)
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'
  say(text.speed, left, 800, 44, soft)
  say(`${mock.score.errorPercent}% ${text.errors}`, left, 862, 44, soft)

  // Speed of each minute. The oldest saved mocks do not have it.
  const speeds = mock.score.speedSec == null ? [] : mock.minutes.map((m) => m.wpm)
  if (speeds.length > 1) {
    const top = 950
    const bottom = 1160
    const peak = Math.max(...speeds, 1)
    ctx.strokeStyle = '#2b2b2b'
    ctx.lineWidth = 2
    for (const y of [top, (top + bottom) / 2, bottom]) {
      ctx.beginPath()
      ctx.moveTo(left, y)
      ctx.lineTo(W - left, y)
      ctx.stroke()
    }
    ctx.strokeStyle = green
    ctx.lineWidth = 5
    ctx.lineJoin = 'round'
    ctx.beginPath()
    speeds.forEach((v, n) => {
      const x = left + (n * (W - left * 2)) / (speeds.length - 1)
      ctx.lineTo(x, bottom - (v / peak) * (bottom - top))
    })
    ctx.stroke()
  }

  say(formatDayMonthYear(mock.at, lang), left, 1270, 36, soft)
  ctx.textAlign = 'right'
  say(window.location.host, W - left, 1270, 36, soft)
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}

export function ScorecardShare({ mock, lang }: Props) {
  const copy = t(lang)
  const text = TEXT[lang]
  const [msg, setMsg] = useState<string | null>(null)

  const share = async () => {
    const blob = await drawCard(mock, lang).catch(() => null)
    if (!blob) {
      setMsg(text.failed)
      return
    }
    const file = new File([blob], 'typing-desk-result.png', { type: 'image/png' })
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: copy.brand })
        setMsg(text.opened)
        return
      }
    } catch (err) {
      // Closing the share sheet is not a failure.
      if ((err as Error).name === 'AbortError') return
    }
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = file.name
    a.click()
    URL.revokeObjectURL(url)
    setMsg(text.saved)
  }

  return (
    <>
      <button type="button" onClick={() => void share()} className="btn btn-main">
        <Icon name="share" />
        {copy.shareCard}
      </button>
      {msg && (
        <p role="status" className="basis-full text-ink-soft">
          {msg}
        </p>
      )}
    </>
  )
}
