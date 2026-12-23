'use client'

import { useEffect, useRef } from 'react'

const COLOURS = ['#ffd02e', '#ff5a1f', '#1f3bff', '#4fbdff', '#35b37e', '#ff6fae']

/** One short burst over the page. Skipped when the device asks for less motion. */
export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const w = (canvas.width = window.innerWidth)
    const h = (canvas.height = window.innerHeight)
    const bits = Array.from({ length: 130 }, (_, i) => {
      const left = i % 2 === 0
      return {
        x: left ? -10 : w + 10,
        y: h * 0.62,
        vx: (left ? 1 : -1) * (4 + Math.random() * 11) * Math.min(1.4, w / 900),
        vy: -9 - Math.random() * 11,
        size: 7 + Math.random() * 8,
        turn: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.35,
        colour: COLOURS[i % COLOURS.length]!,
      }
    })
    let frame = 0
    let last = performance.now()
    const start = last
    const draw = (now: number) => {
      // Same speed on 60 Hz and 120 Hz screens.
      const step = Math.min(3, (now - last) / 16.7)
      last = now
      ctx.clearRect(0, 0, w, h)
      if (now - start > 2600) return
      ctx.globalAlpha = Math.min(1, (2600 - (now - start)) / 500)
      for (const b of bits) {
        b.vy += 0.38 * step
        b.vx *= 0.99
        b.x += b.vx * step
        b.y += b.vy * step
        b.turn += b.spin * step
        ctx.save()
        ctx.translate(b.x, b.y)
        ctx.rotate(b.turn)
        ctx.fillStyle = b.colour
        ctx.fillRect(-b.size / 2, -b.size / 3, b.size, b.size * 0.62)
        ctx.restore()
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [])

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[90]" />
}
