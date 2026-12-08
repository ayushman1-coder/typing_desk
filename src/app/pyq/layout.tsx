import type { Metadata } from 'next'
import { GuestProvider } from '@/components/pyq/GuestProvider'
import { PyqNav } from '@/components/pyq/PyqNav'
import './pyq.css'

export const metadata: Metadata = {
  title: 'Meridian PYQ — JEE Main practice',
  description:
    'Practice JEE Main previous year questions by year, chapter, or custom filters. Guest mode — no login required.',
}

export default function PyqLayout({ children }: { children: React.ReactNode }) {
  return (
    <GuestProvider>
      <div className="pyq-shell">
        <PyqNav />
        <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
          {children}
        </main>
      </div>
    </GuestProvider>
  )
}
