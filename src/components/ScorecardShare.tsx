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
  const say = (words: string, x: number, y: number, size: number, colour: string, wide = false, max?: number) => {
    ctx.font = `800 ${size}px ${family}`
    if ('fontStretch' in ctx) ctx.fontStretch = wide ? 'expanded' : 'normal'
    ctx.fillStyle = colour
    // A long exam name shrinks to fit.
    const width = ctx.measureText(words).width
    if (max && width > max) ctx.font = `800 ${Math.floor((size * max) / width)}px ${family}`
    ctx.fillText(words, x, y)
  }
  const box = (x: number, y: number, w: number, h: number, r: number | number[], colour: string) => {
    ctx.fillStyle = colour
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fill()
  }

  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.8)
  sky.addColorStop(0, '#4fbdff')
  sky.addColorStop(1, '#d3f0ff')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#fff3b0'
  ctx.beginPath()
  ctx.arc(900, 190, 84, 0, Math.PI * 2)
  ctx.fill()

  say(copy.brand, 72, 118, 46, '#10123a', true)
  const preset = getPreset(mock.presetId)
  say(lang === 'hi' ? preset.nameHi : mock.presetName, 72, 214, 58, '#10123a', true, W - 340)
  say(String(mock.score.netWpm), 60, 560, 380, '#10123a', true)
  say(text.speed, 72, 640, 56, '#10123a')
  say(`${mock.score.errorPercent}% ${text.errors}`, 72, 722, 56, '#10123a')

  // City, hills and line
  const towers = [
    [0, 90, 210], [100, 120, 150], [240, 80, 250], [340, 130, 170], [500, 90, 230],
    [610, 140, 140], [770, 90, 270], [880, 110, 180], [1000, 90, 220],
  ] as const
  for (const [x, w, h] of towers) {
    box(x, 1080 - h, w, h, 10, '#74bcec')
    ctx.fillStyle = '#d9f2ff'
    for (let y = 1080 - h + 18; y < 1060; y += 32) {
      for (let wx = x + 14; wx < x + w - 18; wx += 26) ctx.fillRect(wx, y, 13, 15)
    }
  }
  ctx.fillStyle = '#35b37e'
  ctx.fill(new Path2D(`M0 1070c260-60 480-40 700-10 160 20 280 0 380-20v200H0z`))
  ctx.fillStyle = '#1f9a69'
  ctx.fillRect(0, 1190, W, H - 1190)
  for (let x = 60; x < W; x += 250) box(x, 1160, 56, 110, 6, '#c3d0e2')
  box(0, 1148, W, 20, 0, '#f2f6fb')
  ctx.fillStyle = '#6d7a99'
  ctx.fillRect(0, 1143, W, 5)

  // Train: the same shapes as the site's train, 700 units wide.
  ctx.save()
  ctx.translate(-420, 1032)
  ctx.scale(1.45, 1.45)
  box(8, 62, 660, 13, 6, '#23264f')
  for (const x of [0, 235]) {
    box(x, 12, 229, 56, 9, '#ffffff')
    box(x, 48, 229, 20, [0, 0, 9, 9], '#ff5a1f')
    box(x, 43, 229, 5, 0, '#ffd02e')
    box(x + 9, 21, 211, 17, 5, '#10123a')
  }
  ctx.clip(new Path2D('M470 12H596c30 0 56 12 78 32 8 7 12 12 12 17 0 5-4 7-10 7H470z'))
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(470, 8, 230, 64)
  ctx.fillStyle = '#ff5a1f'
  ctx.fill(new Path2D('M470 48h110c40 0 60-8 78-22l42 12v36H470z'))
  ctx.fillStyle = '#ffd02e'
  ctx.fill(new Path2D('M470 43h108c36 0 56-7 72-20l8 3c-18 15-40 22-78 22H470z'))
  ctx.fillStyle = '#10123a'
  ctx.fill(new Path2D('M479 21h106a5 5 0 010 17H479z'))
  ctx.fill(new Path2D('M604 17c18 3 34 10 47 20l-10 5c-14-6-28-12-37-25z'))
  ctx.restore()

  // Sign
  ctx.font = `800 82px ${family}`
  if ('fontStretch' in ctx) ctx.fontStretch = 'expanded'
  const pass = copy.qualified
  const wide = ctx.measureText(pass).width
  const signX = W - wide - 72 - 110
  box(signX + wide / 2 + 34, 940, 24, 205, 0, '#10123a')
  box(signX, 800, wide + 110, 168, 34, '#e0a800')
  box(signX, 790, wide + 110, 168, 34, '#ffd02e')
  say(pass, signX + 55, 902, 82, '#10123a', true)

  say(formatDayMonthYear(mock.at, lang), 72, 1305, 38, '#ffffff')
  ctx.textAlign = 'right'
  say(window.location.host, W - 72, 1305, 38, '#ffffff')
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
