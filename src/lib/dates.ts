/** Dates as people say them. Storage stays YYYY-MM-DD or epoch ms. */

/** YYYY-MM-DD in the learner's own time zone (toISOString would give the UTC day). */
export function localDay(d = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${String(d.getDate()).padStart(2, '0')}`
}

type Lang = 'en' | 'hi'

const MONTHS: Record<Lang, string[]> = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
}

function toDate(value: string | number | Date): Date | null {
  // A plain day has no time zone, so it must not be read as midnight UTC.
  const day = typeof value === 'string' ? value.match(/^(\d{4})-(\d{2})-(\d{2})$/) : null
  const date = day ? new Date(+day[1]!, +day[2]! - 1, +day[3]!) : new Date(value)
  return Number.isFinite(date.getTime()) ? date : null
}

/** 4 February */
export function formatDayMonth(value: string | number | Date, lang: Lang): string {
  const date = toDate(value)
  return date ? `${date.getDate()} ${MONTHS[lang][date.getMonth()]}` : ''
}

/** 4 February 2027 */
export function formatDayMonthYear(value: string | number | Date, lang: Lang): string {
  const date = toDate(value)
  return date ? `${formatDayMonth(date, lang)} ${date.getFullYear()}` : ''
}

/** 45 sec, 2 min */
export function formatDuration(seconds: number, lang: Lang): string {
  return seconds < 60
    ? `${seconds} ${lang === 'hi' ? 'सेकंड' : 'sec'}`
    : `${Math.round(seconds / 60)} ${lang === 'hi' ? 'मिनट' : 'min'}`
}
