'use client'

import { useRef, useState } from 'react'
import type { ExamMock } from '../lib/examStorage'
import { t, type UiLang } from '../lib/i18n'

type Props = {
  mock: ExamMock
  lang: UiLang
}

export function ScorecardShare({ mock, lang }: Props) {
  const copy = t(lang)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [msg, setMsg] = useState<string | null>(null)

  const draw = () => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const w = 1080
    const h = 720
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, '#0b2e2a')
    g.addColorStop(1, '#134e4a')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#5eead4'
    ctx.font = '700 28px sans-serif'
    ctx.fillText('MERIDIAN', 72, 90)
    ctx.fillStyle = '#e7f6f2'
    ctx.font = '800 52px sans-serif'
    ctx.fillText(mock.score.qualified ? 'QUALIFIED' : 'NOT QUALIFIED', 72, 170)
    ctx.font = '500 28px sans-serif'
    ctx.fillStyle = '#b7d4ce'
    ctx.fillText(mock.presetName, 72, 230)
    ctx.fillStyle = '#e7f6f2'
    ctx.font = '700 40px sans-serif'
    ctx.fillText(`${mock.score.netWpm} exam net WPM`, 72, 320)
    ctx.fillText(`${mock.score.errorPercent}% errors`, 72, 380)
    ctx.font = '500 24px sans-serif'
    ctx.fillStyle = '#99c2bb'
    const day = new Date(mock.at).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
    ctx.fillText(
      `${day} · ${mock.language === 'hindi' ? 'Hindi' : 'English'} · ${mock.category}${
        mock.device === 'phone' ? ' · phone' : ''
      }`,
      72,
      450,
    )
    ctx.fillText(
      `${mock.score.fullMistakes} full · ${mock.score.halfMistakes} half · ${mock.score.keyDepressions} key depressions`,
      72,
      500,
    )
    ctx.font = '500 20px sans-serif'
    ctx.fillText('Local mock · check the official notification', 72, 640)
    return canvas
  }

  const share = async () => {
    const canvas = draw()
    if (!canvas) return
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'))
    if (!blob) return
    const file = new File([blob], 'meridian-scorecard.png', { type: 'image/png' })
    try {
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Meridian scorecard',
          text: `${mock.presetName}: ${mock.score.netWpm} exam net WPM, ${mock.score.errorPercent}% errors`,
        })
        setMsg('Opened share sheet')
        return
      }
    } catch {
      /* fall through to download */
    }
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'meridian-scorecard.png'
    a.click()
    URL.revokeObjectURL(url)
    setMsg('Downloaded PNG — attach it in WhatsApp or Telegram')
  }

  return (
    <div>
      <canvas ref={canvasRef} className="hidden" />
      <button
        type="button"
        onClick={() => void share()}
        className="min-h-11 rounded-xl bg-teal px-4 py-2 text-sm font-semibold text-on-strong"
      >
        {copy.shareCard}
      </button>
      {msg && <p className="mt-2 text-xs text-pending">{msg}</p>}
    </div>
  )
}
