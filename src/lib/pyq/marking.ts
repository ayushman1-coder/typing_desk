import type { QuestionType, ScoreResult } from './types'

export function scoreAnswer(input: {
  type: QuestionType | string
  correct_option: string | null | undefined
  correct_value: string | null | undefined
  value_tolerance: number | null | undefined
  selected_option: string | null | undefined
  numerical_response: string | null | undefined
  marks: number | null | undefined
  negative_marks: number | null | undefined
}): ScoreResult {
  const marks = Number(input.marks ?? 4)
  const negative = Number(input.negative_marks ?? 1)
  const type = input.type

  const hasSelection =
    (input.selected_option != null && String(input.selected_option).trim() !== '') ||
    (input.numerical_response != null &&
      String(input.numerical_response).trim() !== '')

  if (!hasSelection) {
    return { isCorrect: false, marksAwarded: 0 }
  }

  if (type === 'numerical') {
    const expected = parseFloat(String(input.correct_value ?? ''))
    const actual = parseFloat(String(input.numerical_response ?? ''))
    if (!Number.isFinite(expected) || !Number.isFinite(actual)) {
      return { isCorrect: false, marksAwarded: -negative }
    }
    const tol = Number(input.value_tolerance ?? 0)
    const ok = Math.abs(actual - expected) <= (Number.isFinite(tol) ? tol : 0)
    return {
      isCorrect: ok,
      marksAwarded: ok ? marks : -negative,
    }
  }

  const correct = normalizeOption(input.correct_option)
  const selected = normalizeOption(input.selected_option)

  if (!correct || !selected) {
    return { isCorrect: false, marksAwarded: -negative }
  }

  if (type === 'mcq_multi') {
    const ok = sortLetters(correct) === sortLetters(selected)
    return {
      isCorrect: ok,
      marksAwarded: ok ? marks : -negative,
    }
  }

  const ok = correct === selected
  return {
    isCorrect: ok,
    marksAwarded: ok ? marks : -negative,
  }
}

function normalizeOption(value: string | null | undefined): string {
  return String(value ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-D0-9,|]/g, '')
}

function sortLetters(value: string): string {
  return value
    .replace(/[^A-D]/g, '')
    .split('')
    .sort()
    .join('')
}
