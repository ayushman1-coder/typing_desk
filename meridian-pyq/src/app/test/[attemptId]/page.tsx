'use client'

import { useParams } from 'next/navigation'
import { AttemptRunner } from '@/components/AttemptRunner'

export default function TestAttemptPage() {
  const { attemptId } = useParams<{ attemptId: string }>()
  return <AttemptRunner attemptId={attemptId} mode="test" />
}
