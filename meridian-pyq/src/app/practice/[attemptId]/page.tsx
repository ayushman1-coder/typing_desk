'use client'

import { useParams } from 'next/navigation'
import { AttemptRunner } from '@/components/AttemptRunner'

export default function PracticeAttemptPage() {
  const { attemptId } = useParams<{ attemptId: string }>()
  return <AttemptRunner attemptId={attemptId} mode="practice" />
}
