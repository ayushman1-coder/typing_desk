import type { ExamPaper } from './types'

const MONTHS: Record<string, string> = {
  jan: 'January',
  january: 'January',
  feb: 'February',
  february: 'February',
  mar: 'March',
  march: 'March',
  apr: 'April',
  april: 'April',
  may: 'May',
  jun: 'June',
  june: 'June',
  jul: 'July',
  july: 'July',
  aug: 'August',
  august: 'August',
  sep: 'September',
  sept: 'September',
  september: 'September',
  oct: 'October',
  october: 'October',
  nov: 'November',
  november: 'November',
  dec: 'December',
  december: 'December',
}

export function formatQuestionType(type: string): string {
  return type.replace(/_/g, ' ')
}

export function paperSessionLabel(paper: Pick<ExamPaper, 'id' | 'sessionLabel' | 'examDate'>): string {
  if (paper.sessionLabel && paper.sessionLabel !== 'Main') {
    return paper.sessionLabel
  }
  const id = paper.id.toLowerCase()
  for (const [key, label] of Object.entries(MONTHS)) {
    if (new RegExp(`(?:^|[-_])${key}(?:[-_]|$)`).test(id)) return label
  }
  if (/offline/.test(id)) return 'Offline'
  if (/online/.test(id)) return 'Online'
  if (paper.examDate) {
    const m = paper.examDate.match(/^\d{4}-(\d{2})/)
    const map: Record<string, string> = {
      '01': 'January',
      '02': 'February',
      '03': 'March',
      '04': 'April',
      '05': 'May',
      '06': 'June',
      '07': 'July',
      '08': 'August',
      '09': 'September',
      '10': 'October',
      '11': 'November',
      '12': 'December',
    }
    if (m && map[m[1]]) return map[m[1]]
  }
  return 'Main'
}

export function formatPaperHeading(paper: ExamPaper): string {
  const session = paperSessionLabel(paper)
  const date = paper.examDate ? formatExamDate(paper.examDate, true) : null
  const shift = paper.shift != null ? `Shift ${paper.shift}` : null
  return [String(paper.year), session, date, shift].filter(Boolean).join(' · ')
}

function formatExamDate(iso: string, withYear: boolean): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return iso
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ]
  const label = `${Number(m[3])} ${months[Number(m[2]) - 1] || m[2]}`
  return withYear ? `${label} ${m[1]}` : label
}

export function formatPaperListTitle(paper: {
  id: string
  sessionLabel: string | null
  examDate: string | null
  shift: number | null
}): string {
  const session = paperSessionLabel({
    id: paper.id,
    sessionLabel: paper.sessionLabel,
    examDate: paper.examDate,
  })
  const date = paper.examDate ? formatExamDate(paper.examDate, false) : null
  const shift = paper.shift != null ? `Shift ${paper.shift}` : null
  return [session, date, shift].filter(Boolean).join(' · ')
}

/** Soften common OCR glue outside math (run after math tokens are extracted). */
export function softenPlainSpacing(text: string): string {
  return String(text || '')
    .replace(/([.,;:])([A-Za-z])/g, '$1 $2')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
}

const MONTH_NUM: Record<string, string> = {
  jan: '01',
  january: '01',
  feb: '02',
  february: '02',
  mar: '03',
  march: '03',
  apr: '04',
  april: '04',
  may: '05',
  jun: '06',
  june: '06',
  jul: '07',
  july: '07',
  aug: '08',
  august: '08',
  sep: '09',
  sept: '09',
  september: '09',
  oct: '10',
  october: '10',
  nov: '11',
  november: '11',
  dec: '12',
  december: '12',
}

/** Sort key YYYYMMDDNN for chronological paper lists (shift as NN). */
export function paperChronoKey(paper: {
  id: string
  examDate: string | null
  shift: number | null
  year?: number
}): string {
  const shift = String(paper.shift ?? 0).padStart(2, '0')
  if (paper.examDate && /^\d{4}-\d{2}-\d{2}/.test(paper.examDate)) {
    return `${paper.examDate.slice(0, 10).replace(/-/g, '')}${shift}`
  }
  const id = paper.id.toLowerCase()
  const m = id.match(
    /(?:^|[-_])(\d{1,2})[-_](jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december)(?:[-_]|$)/i,
  )
  const yearMatch = id.match(/(?:^|[-_])(20\d{2})(?:[-_]|$)/)
  const year =
    yearMatch?.[1] ||
    (paper.year != null ? String(paper.year) : '0000')
  if (m) {
    const day = m[1].padStart(2, '0')
    const month = MONTH_NUM[m[2].toLowerCase()] || '00'
    return `${year}${month}${day}${shift}`
  }
  return `${year}0000${shift}${id}`
}

export function assetPublicUrl(
  url: string | null | undefined,
  path?: string | null,
): string | null {
  if (url && (url.startsWith('/') || url.startsWith('http'))) return url
  if (url) return url
  if (!path) return null
  const cleaned = String(path).replace(/^\/+/, '').replace(/^assets\//, '')
  if (!cleaned) return null
  return `/api/pyq/assets/${cleaned}`
}

export function friendlyPyqError(code: string): string {
  switch (code) {
    case 'no_questions':
      return 'No questions match these filters. Try removing a filter or raising the limit.'
    case 'filter_failed':
      return 'Could not preview that filter. Please try again.'
    case 'start_failed':
      return 'Could not start the attempt. Please try again.'
    case 'failed_to_load':
      return 'Could not load this page. Please refresh.'
    case 'attempt_not_found':
      return 'This attempt was not found.'
    case 'paper_not_found':
      return 'This paper was not found.'
    default:
      return code.replace(/_/g, ' ')
  }
}
