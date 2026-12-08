import type { Metadata } from 'next'
import { GuestProvider } from '@/components/pyq/GuestProvider'
import { PyqNav } from '@/components/pyq/PyqNav'

export const metadata: Metadata = {
  title: 'JEE Main PYQ — Practice previous year questions',
  description:
    'Practice JEE Main previous year questions by year, chapter, or custom filters. Guest mode — no login required.',
}

export default function PyqLayout({ children }: { children: React.ReactNode }) {
  return (
    <GuestProvider>
      <div className="min-h-dvh bg-transparent">
        <PyqNav />
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </GuestProvider>
  )
}
