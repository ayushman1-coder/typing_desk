import type { Metadata } from 'next'
import TypingDeskApp from '../components/TypingDeskApp'

export const metadata: Metadata = { alternates: { canonical: '/' } }

/** Home opens Learn — adaptive key unlock path. */
export default function HomePage() {
  return <TypingDeskApp initialView="learn" />
}
